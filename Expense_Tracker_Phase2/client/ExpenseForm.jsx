import React, { useState } from 'react';

function getTodayString() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
}

export default function ExpenseForm({ expense, onSave, onCancel, busy }) {
    // One form is used both for creating a new expense and for editing an existing one.
    const [form, setForm] = useState(
        expense || { amount: '', category: '', date: getTodayString(), description: '' }
    );

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(form);
    };

    return (
        <section>
            <h2>{expense ? 'Edit expense' : 'Add expense'}</h2>
            <form onSubmit={handleSubmit}>
                <label>
                    Amount ($)
                    <input
                        type="number"
                        name="amount"
                        min="0.01"
                        max="99999999.99"
                        step="0.01"
                        required
                        value={form.amount}
                        onChange={handleChange}
                    />
                </label>
                <label>
                    Category
                    <input
                        name="category"
                        list="categories"
                        required
                        maxLength="50"
                        value={form.category}
                        onChange={handleChange}
                    />
                </label>
                <datalist id="categories">
                    <option value="Groceries" />
                    <option value="Transportation" />
                    <option value="Dining" />
                    <option value="Utilities" />
                </datalist>
                <label>
                    Date
                    <input
                        type="date"
                        name="date"
                        required
                        value={form.date}
                        onChange={handleChange}
                    />
                </label>
                <label>
                    Description (optional)
                    <textarea
                        name="description"
                        rows="3"
                        maxLength="250"
                        value={form.description}
                        onChange={handleChange}
                    />
                </label>
                <div className="actions">
                    <button className="primary" disabled={busy}>Save expense</button>
                    <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>
                </div>
            </form>
        </section>
    );
}