import React from 'react';
import Filters from './Filters.jsx';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function ExpenseList({ expenses, onEdit, onDelete, busy, categories, filtered, onFilter })
{
    return (
        <section>
            <h2>My expenses</h2>
            <Filters categories={categories} busy={busy} onApply={onFilter} />
            {filtered && <p className="hint">
                Showing {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} totaling {' '}
                {dollars.format(expenses.reduce((sum, expense) => sum + Number(expense.amount), 0))}
            </p>}
            {expenses.length === 0 ?
                <p>{filtered ? 'No expenses match these filters.' : 'No expenses yet. Add your first expense above.'}</p> :
                <div className="table-wrap">
                    <table>
                        <thead><tr>
                            <th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th>Actions</th>
                        </tr></thead>
                        <tbody>
                            {expenses.map(expense => (
                                <tr key={expense.id}>
                                    <td>{expense.date}</td>
                                    <td>{expense.category}</td>
                                    <td>{expense.description || '—'}</td>
                                    <td>{dollars.format(expense.amount)}</td>
                                    <td><div className="actions">
                                        <button disabled={busy} onClick={() => onEdit(expense)}>Edit</button>
                                        <button disabled={busy} onClick={() => onDelete(expense)}>Delete</button>
                                    </div></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            }
        </section>
    );
}
