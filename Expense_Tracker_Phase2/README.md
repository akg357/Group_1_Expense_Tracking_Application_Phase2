# Expense Tracker Application

CS 312 Phase 2. Add an expense, view the list, edit an entry, or delete it.
The home page shows a monthly summary with charts, and the list can be filtered.
Each expense has an amount in dollars, a category, a date, and an optional description.
Select a suggested category or type your own.

## Run locally

Use Node.js 22.12 or newer and a running PostgreSQL server.
Open a terminal in the folder containing package.json.

1. Create a database named `expense_tracker` in pgAdmin, or run `createdb -U postgres expense_tracker` once. Use your own PostgreSQL username if it differs.
2. Copy `.env.example` to `.env` with `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`).
3. Open `.env` and set PGUSER and PGPASSWORD to your local PostgreSQL login. Check the host and port if you changed PostgreSQL's defaults.
4. Run these commands in order:

   ```sh
   npm ci
   npm run build
   npm start
   ```

5. Open http://127.0.0.1:3000 in your browser. Press Ctrl+C in the terminal to stop the server.

The server creates the expenses table at startup. Expenses stay in PostgreSQL after you close the browser or restart the app. After editing React or CSS files, run `npm run build` again and refresh the page. After editing the server, restart `npm start`.

## Where to look

- `database/schema.sql` defines the expenses table.
- `server/index.js` connects to PostgreSQL, checks inputs, and handles the expense routes, the filters, and the summary and category totals.
- `client/main.jsx` switches views and sends requests with fetch.
- `client/ExpenseForm.jsx` handles adding and editing.
- `client/ExpenseList.jsx` displays saved expenses and the Edit and Delete buttons.
- `client/Filters.jsx` holds the date, category, and amount filters above the list.
- `client/Summary.jsx` shows the monthly summary, the month buttons, and the pie and bar charts (Recharts).
- `client/style.css` styles the pages.

## Try the Phase 1 demo

Add a $12.50 Groceries expense, enter a date, and save it. Refresh to verify it is still there. Edit the amount to $15.00 and save. Click Delete, cancel once to keep the expense, then delete and confirm. The list should return to its empty state.

## Phase 2 routes

- `GET /api/expenses?from=&to=&category=&min=&max=` lists expenses. Every filter is optional.
- `GET /api/categories` lists each category once with its total and count. Upper and lower case count as the same category.
- `GET /api/summary?month=YYYY-MM` returns the total, average per day, largest expense, last month's total, the category breakdown, spending for each day of the month, and spending for each month of that year.

The average per day uses every day of a past month, only the days so far for the current month, and zero for a month that has not started.

## Try the Phase 2 demo

Add a few expenses across two or three months with different categories. Open Monthly summary, use Prev and Next to move between months, and click a slice of the pie chart to see the expenses in that category. Switch the bar chart between Daily and Yearly. On My expenses, filter by category or an amount range, then click Clear.
