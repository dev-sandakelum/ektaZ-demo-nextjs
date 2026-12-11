'use client';

// ItemEditor — React port of the line-item editor used by the Orders and
// Invoices create/edit forms (.item-editor markup from the original).

import Ic from './Ic';

/**
 * items: [{ description|name, qty, price }]
 * onChange(items)
 * labels: { desc: 'Description', add: '+ Add line item' }
 * totals: optional { taxPct, onTaxChange } to render the totals block
 */
export function ItemEditor({ items, onChange, labels = {}, totals }) {
    const descKey = labels.descKey || 'description';
    const update = (i, patch) => {
        const next = items.map((it, j) => (j === i ? { ...it, ...patch } : it));
        onChange(next);
    };
    const subtotal = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
    const tax = totals ? subtotal * ((Number(totals.taxPct) || 0) / 100) : 0;
    const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

    return (
        <div className="item-editor">
            <div className="item-editor-head">
                <span>{labels.desc || 'Description'}</span>
                <span>Qty</span>
                <span>Unit price</span>
                <span style={{ textAlign: 'right' }}>{labels.total || 'Amount'}</span>
                <span></span>
            </div>
            <div id="invItemsRows">
                {items.map((it, i) => (
                    <div className="item-editor-row" key={i}>
                        <input
                            type="text"
                            placeholder={labels.descPlaceholder || 'Description'}
                            value={it[descKey] ?? ''}
                            onChange={(e) => update(i, { [descKey]: e.target.value })}
                        />
                        <input
                            type="number" min={1} step={1}
                            value={it.qty}
                            onChange={(e) => update(i, { qty: e.target.value })}
                        />
                        <input
                            type="number" min={0} step={0.01}
                            value={it.price}
                            onChange={(e) => update(i, { price: e.target.value })}
                        />
                        <span className="item-total">
                            {money((Number(it.qty) || 0) * (Number(it.price) || 0))}
                        </span>
                        <button
                            type="button" className="item-remove" aria-label="Remove line"
                            onClick={() => onChange(items.filter((_, j) => j !== i))}
                        >
                            <Ic name="close" width={14} height={14} />
                        </button>
                    </div>
                ))}
            </div>
            <button
                type="button" className="item-editor-add"
                onClick={() => onChange([...items, { [descKey]: '', qty: 1, price: 0 }])}
            >
                {labels.add || '+ Add line item'}
            </button>
            {totals ? (
                <div className="item-editor-totals">
                    <span>
                        <span className="t-label">Subtotal</span>
                        <span className="t-value">{money(subtotal)}</span>
                    </span>
                    <span>
                        <span className="t-label">Tax %</span>
                        <span className="t-value">
                            <input
                                type="number" min={0} max={100} step={0.5}
                                value={totals.taxPct}
                                onChange={(e) => totals.onTaxChange?.(e.target.value)}
                                style={{ width: 56, border: '1px solid transparent', borderRadius: 8, padding: '5px 8px', background: 'var(--field)', fontFamily: 'var(--mono)', fontSize: '12.5px', color: 'var(--ink)' }}
                            />%
                        </span>
                    </span>
                    <span>
                        <span className="t-label">Tax</span>
                        <span className="t-value">{money(tax)}</span>
                    </span>
                    <span className="grand">
                        <span className="t-label">Total</span>
                        <span className="t-value">{money(subtotal + tax)}</span>
                    </span>
                </div>
            ) : null}
        </div>
    );
}

export default ItemEditor;
