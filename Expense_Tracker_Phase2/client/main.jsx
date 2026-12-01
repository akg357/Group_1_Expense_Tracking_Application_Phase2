import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ExpenseForm from './ExpenseForm.jsx';
import ExpenseList from './ExpenseList.jsx';
import Summary from './Summary.jsx';
import './style.css';

async function request(path, options) {
    const response = await fetch('/api' + path, options);
    if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error || 'Could not complete the request.');
    }
    if (response.status !== 204) {
        return response.json();
    }
}

function App() {
    const [expenses, setExpenses] = useState([]);
    // Summary is treated as the landing page.
    const [page, setPage] = useState('summary');
    const [month, setMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });
    const [filters, setFilters] = useState({});
    const [categories, setCategories] = useState([]);
    const [editing, setEditing] = useState(null);
    const [busy, setBusy] = useState(true);
    const [loaded, setLoaded] = useState(false);
    const [message, setMessage] = useState('');

    const loadList = async (useFilters = filters) => {
        setBusy(true);
        setMessage('');
        try {
            // Blank filters are skipped when building the query string.
            const params = new URLSearchParams();
            for (const [name, value] of Object.entries(useFilters)) {
                if (value) {
                    params.set(name, value);
                }
            }
            const query = params.toString();
            setExpenses(await request('/expenses' + (query ? '?' + query : '')));
            setCategories(await request('/categories'));
            setLoaded(true);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setBusy(false);
        }
    };

    useEffect(() => {
        loadList();
    }, []);

    const showList = () => {
        setMessage('');
        setPage('list');
    };

    const showSummary = () => {
        setMessage('');
        setPage('summary');
    };

    const applyFilters = (form) => {
        setFilters(form);
        loadList(form);
    };

    const openForm = (expense) => {
        setEditing(expense);
        setMessage('');
        setPage('form');
    };

    const saveExpense = async (form) => {
        setBusy(true);
        setMessage('');
        try {
            const path = editing ? '/expenses/' + editing.id : '/expenses';
            await request(path, {
                method: editing ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });

            // Refresh both the list and the categories.
            await loadList();
            setPage('list');
            setMessage(editing ? 'Expense updated.' : 'Expense added.');
        } catch (error) {
            setMessage(error.message);
        } finally {
            setBusy(false);
        }
    };

    const deleteExpense = async (expense) => {
        if (!window.confirm('Delete this ' + expense.category + ' expense?')) {
            return;
        }
        setBusy(true);
        try {
            await request('/expenses/' + expense.id, { method: 'DELETE' });
            setExpenses(expenses.filter((item) => item.id !== expense.id));
            setCategories(await request('/categories'));
            setMessage('Expense deleted.');
        } catch (error) {
            setMessage(error.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <main>
            <header>
                <h1>Expense Tracker</h1>
                <nav aria-label="Expense navigation">
                    <button
                        className={page === 'summary' ? 'current' : ''}
                        disabled={busy}
                        onClick={showSummary}
                    >
                        Monthly summary
                    </button>
                    <button
                        className={page === 'list' ? 'current' : ''}
                        disabled={busy}
                        onClick={showList}
                    >
                        My expenses
                    </button>
                    <button
                        className="primary"
                        disabled={busy || !loaded}
                        onClick={() => openForm(null)}
                    >
                        Add expense
                    </button>
                </nav>
            </header>
            {message && <p role="status">{message}</p>}
            {page === 'summary' ? (
                <Summary request={request} month={month} onMonthChange={setMonth} />
            ) : page === 'form' ? (
                <ExpenseForm
                    key={editing?.id || 'new'}
                    expense={editing}
                    busy={busy}
                    onSave={saveExpense}
                    onCancel={showList}
                />
            ) : loaded ? (
                <ExpenseList
                    expenses={expenses}
                    busy={busy}
                    onEdit={openForm}
                    onDelete={deleteExpense}
                    categories={categories}
                    filtered={Object.values(filters).some(Boolean)}
                    onFilter={applyFilters}
                />
            ) : busy ? (
                <p>Loading expenses…</p>
            ) : (
                <button onClick={() => loadList()}>Try again</button>
            )}
        </main>
    );
}

createRoot(document.getElementById('root')).render(<App />);