import React, { useEffect, useState } from 'react';

import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Same greens as the rest of the app.
const colors = ['#22614d', '#4f8a74', '#7fae9a', '#a8bbb1', '#174c3c', '#cfdcd4', '#5b7a6e', '#93a89e'];

function thisMonth() 
{

    const now = new Date();

    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
}

// Go forward or back by months.
function moveMonth(month, step) 

{
    const date = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + step, 1);
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}

function monthLabel(month) 

{
    const date = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1);
    return date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

export default function Summary({ request, month, onMonthChange }) 

{
    const [summary, setSummary] = useState(null);
    const [message, setMessage] = useState('');

    const [picked, setPicked] = useState(null);

    const [pickedRows, setPickedRows] = useState([]);

    const [chart, setChart] = useState('daily');

    //Reload when the month changes.
    useEffect(() => {
        let current = true;
        setMessage('');
        setPicked(null);
        request('/summary?month=' + month)
            .then(data => { if (current) setSummary(data); })
            .catch(error => { if (current) setMessage(error.message); });
        return () => { current = false; };
    }, [month]);


    //show the expenses in the clicked category.
    const pickCategory = async (category) => 
        {
        if (picked === category) 
            {



            setPicked(null);
            return;
        }
        const last = moveMonth(month, 1) + '-01';
        const end = new Date(last + 'T00:00:00Z');
        end.setUTCDate(end.getUTCDate() - 1);
        const params = new URLSearchParams({
            from: month + '-01', to: end.toISOString().slice(0, 10), category
        });
        try 
        {
            setPickedRows(await request('/expenses?' + params));
            setPicked(category);
        } catch (error) {
            setMessage(error.message);
        }
    };

    if (message) 
        
        {


        return <section><p role="status">{message}</p></section>;


    }
    if (!summary || summary.month !== month) {


        return <section><p>Loading summary…</p></section>;
    }

    const barData = chart === 'daily' ?


        summary.byDay.map(row => ({ name: String(row.day), total: row.total })) :
        summary.byMonth.map(row => ({ name: monthNames[row.month - 1], total: row.total }));

    return (
        <section>
            <div className="month-bar">
                <button onClick={() => onMonthChange(moveMonth(month, -1))} aria-label="Previous month">‹ Prev</button>
                <h2>{monthLabel(month)}</h2>
                <button onClick={() => onMonthChange(moveMonth(month, 1))} aria-label="Next month">Next ›</button>
                {month !== thisMonth() &&
                    <button onClick={() => onMonthChange(thisMonth())}>This month</button>}
            </div>

            <table className="totals">
                <tbody>
                    <tr><th>Total spent</th><td>{dollars.format(summary.total)}</td></tr>
                    <tr><th>Last month</th><td>{dollars.format(summary.lastMonthTotal)}</td></tr>
                    <tr><th>Average per day</th><td>{dollars.format(summary.dailyAverage)}</td></tr>
                    <tr><th>Number of expenses</th><td>{summary.count}</td></tr>
                    <tr><th>{month.slice(0, 4)} total</th><td>{dollars.format(summary.yearTotal)}</td></tr>
                </tbody>
            </table>




            {summary.count === 0 ? <p className="empty">No expenses for this month. Use Prev or Next to look at another month.</p> :
                <div>
                    <div>


                        <h3>Spending by category</h3>
                        <ResponsiveContainer width="100%" height={240}>
                            <PieChart>



                                <Pie data={summary.byCategory} dataKey="total" nameKey="category"


                                    outerRadius={90} onClick={slice => pickCategory(slice.category ?? slice.payload?.category)}>
                                    {summary.byCategory.map((row, i) => (
                                        <Cell key={row.category} fill={colors[i % colors.length]} cursor="pointer"


                                            opacity={picked && picked !== row.category ? 0.4 : 1} />
                                    ))}

                                </Pie>


                                <Tooltip formatter={value => dollars.format(value)} />
                                <Legend />


                            </PieChart>
                        </ResponsiveContainer>
                        <p className="hint">Click a slice or a row to see those expenses.</p>
                    </div>

                    <div>

                        <table className="clickable">

                            <thead><tr><th>Category</th><th>Count</th><th>Amount</th><th>Percent</th></tr></thead>
                            <tbody>

                                {summary.byCategory.map((row, i) => (
                                    <tr key={row.category} className={picked === row.category ? 'picked' : ''}
                                        onClick={() => pickCategory(row.category)}>
                                        <td>{row.category}</td>
                                        <td>{row.count}</td>
                                        <td>{dollars.format(row.total)}</td>
                                        <td>{Math.round(row.total / summary.total * 100)}%</td>
                                   
                                    </tr>
                                ))}


                            
                            </tbody>


                        </table>
                  
                    </div>
                </div>
            }

            {picked &&
                <div>

                    <h3>{picked} in {monthLabel(month)}</h3>


                    <table>
                        <thead><tr><th>Date</th><th>Description</th><th>Amount</th></tr></thead>
                        <tbody>



                            {pickedRows.map(expense => (
                                <tr key={expense.id}>
                                    <td>{expense.date}</td>


                                    <td>{expense.description || '—'}</td>


                                    <td>{dollars.format(expense.amount)}</td>
                                </tr>
                            ))}
                        </tbody>


                    </table>
                </div>
            }

            <div>
                <div className="chart-head">
                    <h3>{chart === 'daily' ? 'Daily spending in ' + monthLabel(month) : 'Monthly spending in ' + month.slice(0, 4)}</h3>
                    <div className="actions">
                        <button className={chart === 'daily' ? 'primary' : ''} onClick={() => setChart('daily')}>Daily</button>
                        <button className={chart === 'yearly' ? 'primary' : ''} onClick={() => setChart('yearly')}>Yearly</button>
                    </div>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={barData}>
                                                <XAxis dataKey="name" interval={chart === 'daily' ? 2 : 0} />
                        <YAxis tickFormatter={value => '$' + value} width={60} />


                        <Tooltip formatter={value => dollars.format(value)}


                            labelFormatter={label => chart === 'daily' ? monthLabel(month).split(' ')[0] + ' ' + label : label} />


                        <Bar dataKey="total" name="Spent" fill="#22614d" />


                    </BarChart>
                </ResponsiveContainer>
            </div>
        </section>
    );
}