import express from 'express';
import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const app = express();
const db = new pg.Pool();
const port = Number(process.env.PORT || 3000);

app.use(express.json());

// Return a date string so the browser shows the day the user entered.
const fields = "id, amount, category, to_char(spent_on, 'YYYY-MM-DD') AS date, description";

// Compare the dates to catch entries like February 30.
function isDate(date)
{
    if (typeof date !== 'string' || !/^[0-9]{4}-\d\d-\d\d$/.test(date) || date.startsWith('0000'))
    {
        return false;
    }
    const day = new Date(date + 'T00:00:00Z');
    return !isNaN(day.getTime()) && day.toISOString().slice(0,10) === date;
}

function readExpense(body = {})
{
    const amount = String(body?.amount ?? '').trim();
    const category = body?.category;
    const date = body?.date;
    const description = body?.description ?? '';

    // The database allows eight digits before the decimal point.
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0)
    {
        throw new Error('Enter a positive amount with up to two decimal places.');
    }
    if (typeof category !== 'string' || !category.trim() || category.trim().length > 50)
    {
        throw new Error('Enter a category with 1 to 50 characters.');
    }

    if (!isDate(date))
    {
        throw new Error('Enter a valid expense date.');
    }
    if (typeof description !== 'string' || description.trim().length > 250)
    {
        throw new Error('Keep the description within 250 characters.');
    }
    return [amount, category.trim(), date, description.trim()];
}

function checkForm(req, res, next)
{
    try
    {
        req.expense = readExpense(req.body);
    }
    catch (error)
    {
        return res.status(400).json({ error: error.message });
    }
    next();
}

app.param('id', (req, res, next, value) =>
{
    if (!/^[1-9]\d*$/.test(value) || Number(value) > 2147483647)
    {
        return res.status(400).json({ error: 'Invalid expense ID.' });
    }
    next();
});

// Build the WHERE part from the filters. Values still use $1, $2...
function readFilters(query = {})
{
    const where = [];
    const values = [];
    const { from, to, category, min, max } = query;

    if (from)
    {
        if (!isDate(from))
        {
            throw new Error('Enter a valid start date.');
        }
        values.push(from);
        where.push('spent_on >= $' + values.length);
    }
    if (to)
    {
        if (!isDate(to))
        {
            throw new Error('Enter a valid end date.');
        }
        if (from && to < from)
        {
            throw new Error('The end date must be on or after the start date.');
        }
        values.push(to);
        where.push('spent_on <= $' + values.length);
    }
    if (category)
    {
        if (typeof category !== 'string' || category.trim().length > 50)
        {
            throw new Error('Keep the category within 50 characters.');
        }
        // Ignore upper/lower case.
        values.push(category.trim().toLowerCase());
        where.push('lower(category) = $' + values.length);
    }
    for (const [value, sign, name] of [[min, '>=', 'minimum'], [max, '<=', 'maximum']])
    {
        if (!value)
        {
            continue;
        }
        if (typeof value !== 'string' || !/^\d{1,8}(\.\d{1,2})?$/.test(value.trim()))
        {
            throw new Error('Enter a valid ' + name + ' amount.');
        }
        values.push(value.trim());
        where.push('amount ' + sign + ' $' + values.length);
    }
    if (min && max && Number(min) > Number(max))
    {
        throw new Error('The minimum amount cannot be more than the maximum.');
    }
    return { sql: where.length ? ' WHERE ' + where.join(' AND ') : '', values };
}

app.get('/api/expenses', async (req, res) =>
{
    let filter;
    try
    {
        filter = readFilters(req.query);
    }
    catch (error)
    {
        return res.status(400).json({ error: error.message });
    }
    const sql = 'SELECT ' + fields + ' FROM expenses' + filter.sql + ' ORDER BY spent_on DESC, id DESC';
    const result = await db.query(sql, filter.values);
    res.json(result.rows);
});

// Total spent per category.
app.get('/api/categories', async (req, res) =>
{
    const result = await db.query(
        'SELECT min(category) AS category, SUM(amount)::float AS total, COUNT(*)::int AS count ' +
        'FROM expenses GROUP BY lower(category) ORDER BY total DESC');
    res.json(result.rows);
});

// Today as YYYY-MM-DD.
function localToday()
{
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return now.getFullYear() + '-' + month + '-' + day;
}

app.get('/api/summary', async (req, res) =>
{
    const month = req.query.month;
    if (typeof month !== 'string' || !isDate(month + '-01'))
    {
        return res.status(400).json({ error: 'Pick a month in the form YYYY-MM.' });
    }
    const start = month + '-01';
    const year = Number(month.slice(0, 4));
    const daysInMonth = new Date(Date.UTC(year, Number(month.slice(5, 7)), 0)).getUTCDate();

    // From the 1st up to the 1st of next month.
    const inMonth = " WHERE spent_on >= $1::date AND spent_on < $1::date + interval '1 month'";

    const totals = await db.query(
        'SELECT COALESCE(SUM(amount), 0)::float AS total, COUNT(*)::int AS count, ' +
        'COALESCE(MAX(amount), 0)::float AS largest FROM expenses' + inMonth, [start]);

    const lastMonth = await db.query(
        "SELECT COALESCE(SUM(amount), 0)::float AS total FROM expenses " +
        "WHERE spent_on >= $1::date - interval '1 month' AND spent_on < $1::date", [start]);

    // pg returns SUM as text so cast it.
    const byCategory = await db.query(
        'SELECT min(category) AS category, SUM(amount)::float AS total, COUNT(*)::int AS count ' +
        'FROM expenses' + inMonth + ' GROUP BY lower(category) ORDER BY total DESC', [start]);

    const byDay = await db.query(
        "SELECT to_char(spent_on, 'YYYY-MM-DD') AS date, SUM(amount)::float AS total " +
        'FROM expenses' + inMonth + ' GROUP BY spent_on ORDER BY spent_on', [start]);

    const byMonth = await db.query(
        'SELECT EXTRACT(MONTH FROM spent_on)::int AS month, SUM(amount)::float AS total ' +
        'FROM expenses WHERE EXTRACT(YEAR FROM spent_on) = $1 GROUP BY 1', [year]);

    // Add $0 for empty days and months.
    const days = [];
    for (let day = 1; day <= daysInMonth; day++)
    {
        const date = month + '-' + String(day).padStart(2, '0');
        const found = byDay.rows.find(row => row.date === date);
        days.push({ day, date, total: found ? found.total : 0 });
    }
    const months = [];
    for (let m = 1; m <= 12; m++)
    {
        const found = byMonth.rows.find(row => row.month === m);
        months.push({ month: m, total: found ? found.total : 0 });
    }

    // Current month only counts days so far. Future months are 0.
    const today = localToday();
    let daysCounted = daysInMonth;
    if (today.slice(0, 7) === month)
    {
        daysCounted = Number(today.slice(8, 10));
    }
    else if (start > today)
    {
        daysCounted = 0;
    }
    const total = totals.rows[0].total;

    res.json({
        month,
        total,
        count: totals.rows[0].count,
        largest: totals.rows[0].largest,
        lastMonthTotal: lastMonth.rows[0].total,
        daysCounted,
        dailyAverage: daysCounted ? Math.round(total / daysCounted * 100) / 100 : 0,
        yearTotal: months.reduce((sum, row) => sum + row.total, 0),
        byCategory: byCategory.rows,
        byDay: days,
        byMonth: months
    });
});

app.post('/api/expenses', checkForm, async (req, res) =>
{
    // pg sends the values separately from the SQL statement.
    const sql = 'INSERT INTO expenses (amount, category, spent_on, description) VALUES ($1,$2,$3,$4) RETURNING ' + fields;
    const result = await db.query(sql, req.expense);
    res.status(201).json(result.rows[0]);
});

app.put('/api/expenses/:id', checkForm, async (req, res) =>
{
    const sql = 'UPDATE expenses SET amount=$1, category=$2, spent_on=$3, description=$4 WHERE id=$5 RETURNING ' + fields;
    const result = await db.query(sql, [...req.expense, req.params.id]);
    if (result.rowCount === 0)
    {
        return res.status(404).json({ error: 'Expense was not found.' });
    }
    res.json(result.rows[0]);
});

app.delete('/api/expenses/:id', async (req, res) =>
{
    const result = await db.query('DELETE FROM expenses WHERE id=$1', [req.params.id]);
    if (result.rowCount === 0)
    {
        return res.status(404).json({ error: 'Expense was not found.' });
    }
    res.sendStatus(204);
});

app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));

app.use((error, req, res, next) =>
{
    if (error.type === 'entity.parse.failed')
    {
        return res.status(400).json({ error: 'Send the expense as valid JSON.' });
    }
    console.error(error.message);
    res.status(500).json({ error: 'Could not complete the request.' });
});

// Set up the expenses table on the first run.
const schema = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8');
await db.query(schema);
app.listen(port, '127.0.0.1', () =>
{
    console.log('Expense Tracker is running at http://127.0.0.1:' + port);
});
