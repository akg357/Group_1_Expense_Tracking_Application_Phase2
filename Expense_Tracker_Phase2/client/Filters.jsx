import React, { useState } from 'react';

const EMPTY_FILTERS = { from: '', to: '', category: '', min: '', max: '' };

export default function Filters({ categories, busy, onApply }) {
    const [form, setForm] = useState(EMPTY_FILTERS);

    const handleChange = (e) => 
        
        
        
        {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onApply(form);
    };

    const handleClear = () => {
        setForm(EMPTY_FILTERS);
        onApply(EMPTY_FILTERS);
    };

    return (
        <form className="filters" onSubmit={handleSubmit}>
            <label>
                From
                <input
                    type="date"
                    name="from"
                    value={form.from}
                    onChange={handleChange}
                />
            </label>


            <label>

                To
                <input

                    type="date"
                    name="to"
                    value={form.to}
                    onChange={handleChange}


                />
            </label>
            <label>
                Category


                <select name="category" value={form.category} onChange={handleChange}>
                    <option value="">All</option>
                    {categories.map((row) => (
                        <option key={row.category} value={row.category}>
                            {row.category}


                        </option>
                    ))}


                </select>
            </label>
            <label>
                Min ($)
                <input
                    type="number"

                    name="min"

                    min="0"
                    step="0.01"
                    value={form.min}
                    onChange={handleChange}
                />


            </label>
            <label>


                Max ($)
                <input
                    type="number"
                    name="max"
                    min="0"
                    step="0.01"
                    value={form.max}
                    onChange={handleChange}

                    
                />
            </label>
            <div className="actions">
                <button className="primary" disabled={busy}>Filter</button>
                <button type="button" disabled={busy} onClick={handleClear}>Clear</button>
            </div>
        </form>
    );
}