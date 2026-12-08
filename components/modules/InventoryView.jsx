'use client';

// Inventory view — React port of js/modules/inventory.js: product table with
// low-stock alerts, stock movements, reorder-all → purchase orders.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox, SelectInput,
    TableContainer, DataTable, Card, CellWithAvatar, StatusBadge, PriorityTag,
} from '@/components/ui/primitives';

export default function InventoryView() {
    const modal = useModal();
    const products = useCollection('products');
    const movements = useCollection('movements');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');
    const [warehouse, setWarehouse] = useState('all');

    const lowStock = products.filter((p) => p.stock <= p.reorder);
    const warehouses = [...new Set(products.map((p) => p.warehouse))];

    const visible = useMemo(() => {
        let list = products;
        if (tab === 'low') list = list.filter((p) => p.stock <= p.reorder);
        else if (tab === 'ok') list = list.filter((p) => p.stock > p.reorder);
        if (warehouse !== 'all') list = list.filter((p) => p.warehouse === warehouse);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((p) => `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q));
        }
        return list;
    }, [products, tab, warehouse, query]);

    const openProductForm = (product = null) => {
        const form = collector({
            name: product?.name || '',
            sku: product?.sku || '',
            category: product?.category || '',
            price: product?.price ?? '',
            warehouse: product?.warehouse || 'Main',
            stock: product?.stock ?? 0,
            reorder: product?.reorder ?? 0,
        });
        modal.form({
            title: product ? `Edit ${product.name}` : 'Add product',
            submitLabel: product ? 'Save changes' : 'Add product',
            children: (
                <>
                    <Field name="name" label="Product name" required {...form.bind('name')} />
                    <div className="form-row">
                        <Field name="sku" label="SKU" required {...form.bind('sku')} half />
                        <Field name="category" label="Category" required options={['Subscription', 'Consulting', 'Support', 'Add-on', 'Training', 'Hardware']} {...form.bind('category')} half />
                    </div>
                    <div className="form-row">
                        <Field name="price" label="Price (USD)" type="number" min={0} step={0.01} required {...form.bind('price')} half />
                        <Field name="warehouse" label="Warehouse" type="select" required options={['Main', 'Digital', 'Austin']} {...form.bind('warehouse')} half />
                    </div>
                    <div className="form-row">
                        <Field name="stock" label="Current stock" type="number" min={0} required {...form.bind('stock')} half />
                        <Field name="reorder" label="Reorder point" type="number" min={0} {...form.bind('reorder')} half />
                    </div>
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.sku || !v.category || !v.price) { Toast.error('Fill in the required fields'); return false; }
                const d = { ...v, price: Number(v.price || 0), stock: Number(v.stock || 0), reorder: Number(v.reorder || 0) };
                if (product) {
                    Store.update('products', product.id, d);
                    Toast.success(`Product ${d.name} updated`);
                } else {
                    Store.create('products', { ...d, id: Store.nextId('products', 'PRD') });
                    Toast.success(`Product ${d.name} added`);
                }
            },
        });
    };

    const openMovementForm = (product) => {
        const form = collector({ type: 'In', qty: 1, ref: '' });
        modal.form({
            title: `Stock movement — ${product.name}`,
            submitLabel: 'Record movement',
            children: (
                <>
                    <Field name="type" label="Type" type="select" required options={[{ value: 'In', label: 'Stock in' }, { value: 'Out', label: 'Stock out' }]} {...form.bind('type')} />
                    <Field name="qty" label="Quantity" type="number" min={1} required {...form.bind('qty')} />
                    <Field name="ref" label="Reference" placeholder="ORD-XXXX or PO-XXXX" required {...form.bind('ref')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.qty || !v.ref) { Toast.error('Fill in the required fields'); return false; }
                const qty = Number(v.qty);
                if (v.type === 'Out' && qty > product.stock) {
                    Toast.error(`Only ${product.stock} in stock — cannot move out ${qty}`);
                    return false;
                }
                const newStock = v.type === 'In' ? product.stock + qty : product.stock - qty;
                Store.update('products', product.id, { stock: newStock });
                Store.create('movements', {
                    id: Store.nextId('movements', 'MOV'),
                    product: product.name, type: v.type, qty, date: isoDate(), ref: v.ref,
                });
                Toast.success(`${v.type === 'In' ? '+' : '−'}${qty} ${product.name} → ${newStock} in stock`);
            },
        });
    };

    const reorderAll = () => {
        modal.confirm({
            title: 'Create purchase orders',
            message: `Create draft purchase orders to restock ${lowStock.length} product${lowStock.length === 1 ? '' : 's'}?`,
            confirmLabel: 'Create POs',
            onConfirm: () => {
                lowStock.forEach((p) => {
                    const qty = Math.max(p.reorder, p.reorder * 2 - p.stock);
                    Store.create('purchaseOrders', {
                        id: Store.nextId('purchaseOrders', 'PO'),
                        supplier: 'TechParts Ltd',
                        items: `${p.name} (${qty})`,
                        amount: qty * p.price,
                        status: 'Pending',
                        date: isoDate(),
                        expected: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
                    });
                });
                Toast.success(`${lowStock.length} purchase order${lowStock.length === 1 ? '' : 's'} created — see Purchasing`);
            },
        });
    };

    return (
        <>
            <PageHeader title="Inventory" description="Stock levels, products, and movement history">
                <Btn variant="secondary" onClick={() => { exportCSV(products, 'ektazept-inventory.csv'); Toast.success('Inventory exported'); }}>Export</Btn>
                <Btn variant="primary" icon="plus" onClick={() => openProductForm()}>Add product</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Products" value={products.length} change={`across ${new Set(products.map((p) => p.category)).size} categories`} />
                <KpiCard label="Low stock" value={lowStock.length} change="at or below reorder point" />
                <KpiCard label="Inventory value" value={`$${Math.round(products.reduce((s, p) => s + p.stock * p.price, 0)).toLocaleString('en-US')}`} change="at current prices" />
                <KpiCard label="Movements (recent)" value={movements.length} change={`${movements.filter((m) => m.type === 'In').length} in / ${movements.filter((m) => m.type === 'Out').length} out`} />
            </KpiGrid>

            {lowStock.length ? (
                <div className="bulk-bar show" style={{ background: 'var(--warning-soft)', borderColor: 'var(--warning)' }}>
                    <span style={{ fontSize: 14, color: 'var(--warning)', fontWeight: 600 }}>
                        {lowStock.length} product{lowStock.length === 1 ? '' : 's'} at or below the reorder point
                    </span>
                    <div className="spacer" />
                    <Btn size="sm" onClick={reorderAll}>Create purchase orders</Btn>
                </div>
            ) : null}

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'all', label: 'All products' },
                    { key: 'low', label: 'Low stock' },
                    { key: 'ok', label: 'In stock' },
                ]}
            >
                <SearchBox placeholder="Search products" value={query} onChange={setQuery} />
                <SelectInput value={warehouse} onChange={setWarehouse} ariaLabel="Warehouse">
                    <option value="all">All warehouses</option>
                    {warehouses.map((w) => <option key={w} value={w}>{w}</option>)}
                </SelectInput>
            </FiltersBar>

            <TableContainer id="productTable">
                <DataTable head={[
                    { label: '' }, { label: 'Product' }, { label: 'SKU' }, { label: 'Category' },
                    { label: 'Price' }, { label: 'Stock' }, { label: 'Reorder at' }, { label: 'Warehouse' }, { label: '' },
                ]}>
                    {visible.map((p) => {
                        const low = p.stock <= p.reorder;
                        return (
                            <tr key={p.id} data-product-id={p.id}>
                                <td><input type="checkbox" className="checkbox" aria-label={`Select ${p.name}`} /></td>
                                <td><CellWithAvatar avatar={p.name.charAt(0)} primary>{p.name}</CellWithAvatar></td>
                                <td className="mono">{p.sku}</td>
                                <td className="table-secondary">{p.category}</td>
                                <td className="table-value">${Number(p.price).toFixed(2)}</td>
                                <td><PriorityTag label={p.stock} tone={low ? 'Urgent' : 'Low'} /></td>
                                <td className="mono">{p.reorder}</td>
                                <td className="table-secondary">{p.warehouse}</td>
                                <td>
                                    <div className="table-actions">
                                        <IconBtn title="Record stock movement" icon="move" onClick={() => openMovementForm(p)} />
                                        <DropdownMenu
                                            items={[
                                                { label: 'Edit product', icon: 'edit', onClick: () => openProductForm(p) },
                                                { label: 'Record movement', icon: 'move', onClick: () => openMovementForm(p) },
                                                '-',
                                                {
                                                    label: 'Delete product', icon: 'trash', danger: true,
                                                    onClick: () => modal.confirm({
                                                        title: 'Delete product',
                                                        message: `Delete ${p.name}? Movement history stays.`,
                                                        confirmLabel: 'Delete',
                                                        danger: true,
                                                        onConfirm: () => { Store.delete('products', p.id); Toast.success('Product deleted'); },
                                                    }),
                                                },
                                            ]}
                                        >
                                            <IconBtn title="More options" icon="dots" />
                                        </DropdownMenu>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </DataTable>
            </TableContainer>

            <Card title="Recent movements" subtitle="stock in and out" flush style={{ marginTop: 16 }}>
                <div className="table-scroll">
                    <DataTable head={[{ label: 'Date' }, { label: 'Product' }, { label: 'Type' }, { label: 'Qty' }, { label: 'Reference' }]}>
                        {movements.map((m) => (
                            <tr key={m.id}>
                                <td className="table-secondary mono">{m.date}</td>
                                <td>{m.product}</td>
                                <td><StatusBadge status={m.type} tone={m.type === 'In' ? 'success' : 'warning'} /></td>
                                <td className="mono">{m.qty}</td>
                                <td className="table-secondary mono">{m.ref}</td>
                            </tr>
                        ))}
                    </DataTable>
                </div>
            </Card>
        </>
    );
}
