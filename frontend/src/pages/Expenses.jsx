import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import client, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import { Field, Input, Select, Textarea } from '../components/Form.jsx';
import { Badge, ConfirmDialog, ErrorAlert, StatCard } from '../components/ui.jsx';
import { fmtDate, fmtMoney, toISODate } from '../utils/format.js';
import { Receipt } from 'lucide-react';

const CATEGORIES = ['Seeds', 'Fertilizer', 'Pesticide', 'Irrigation', 'Labor', 'Equipment', 'Fuel', 'Transport', 'Other'];

const EMPTY = { category: 'Seeds', amount: '', date: toISODate(), description: '', field: '', crop: '' };

export default function Expenses() {
  const { canManage } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [fields, setFields] = useState([]);
  const [crops, setCrops] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [catFilter, setCatFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [e, f, c, s] = await Promise.all([
        client.get('/expenses', { params: { limit: 200, sort: '-date' } }),
        client.get('/fields', { params: { limit: 100, sort: 'name' } }),
        client.get('/crops', { params: { limit: 100, sort: 'name' } }),
        client.get('/expenses/summary'),
      ]);
      setExpenses(e.data.data);
      setFields(f.data.data);
      setCrops(c.data.data);
      setSummary(s.data.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Failed to load expenses.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (x) => {
    setEditing(x);
    setForm({
      category: x.category,
      amount: x.amount,
      date: x.date ? x.date.slice(0, 10) : toISODate(),
      description: x.description,
      field: x.field?._id || x.field || '',
      crop: x.crop?._id || x.crop || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!CATEGORIES.includes(form.category)) errs.category = 'Pick a category';
    const amount = Number(form.amount);
    if (form.amount === '' || Number.isNaN(amount) || amount < 0) errs.amount = 'Enter a valid amount';
    if (!form.date) errs.date = 'Pick a date';
    if (!form.description.trim()) errs.description = 'Description is required';
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setFormErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    const payload = {
      ...form,
      amount: Number(form.amount),
      field: form.field || null,
      crop: form.crop || null,
    };
    try {
      if (editing) await client.put(`/expenses/${editing._id}`, payload);
      else await client.post('/expenses', payload);
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormErrors({ general: errorMessage(err, 'Could not save the expense.') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await client.delete(`/expenses/${toDelete._id}`);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the expense.'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (catFilter && e.category !== catFilter) return false;
      if (monthFilter && !String(e.date).startsWith(monthFilter)) return false;
      return true;
    });
  }, [expenses, catFilter, monthFilter]);

  const filteredTotal = filtered.reduce((s, e) => s + (e.amount || 0), 0);

  const columns = [
    { key: 'date', label: 'Date', render: (e) => fmtDate(e.date), search: (e) => fmtDate(e.date) },
    { key: 'category', label: 'Category', render: (e) => <Badge value={e.category} /> },
    { key: 'description', label: 'Description', render: (e) => <span className="whitespace-normal">{e.description}</span> },
    {
      key: 'link',
      label: 'Field / Crop',
      search: (e) => `${e.field?.name || ''} ${e.crop?.name || ''}`,
      render: (e) => <span className="text-slate-500">{[e.field?.name, e.crop?.name].filter(Boolean).join(' · ') || '—'}</span>,
    },
    { key: 'amount', label: 'Amount', render: (e) => <span className="font-semibold text-slate-800">{fmtMoney(e.amount)}</span>, search: (e) => String(e.amount) },
    {
      key: 'actions',
      label: 'Actions',
      search: () => '',
      render: (e) =>
        canManage ? (
          <div className="flex gap-1">
            <button type="button" className="btn-ghost btn-sm" onClick={() => openEdit(e)} aria-label="Edit expense"><Pencil className="h-4 w-4" /></button>
            <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50" onClick={() => setToDelete(e)} aria-label="Delete expense"><Trash2 className="h-4 w-4" /></button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">View only</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Receipt} label="Total expenses" value={fmtMoney(summary?.total || 0)} subtext={`${summary?.count || 0} records`} tone="bg-amber-100 text-amber-700" />
        <StatCard icon={Receipt} label="Shown (filtered)" value={fmtMoney(filteredTotal)} subtext={`${filtered.length} records`} tone="bg-sky-100 text-sky-700" />
        <div className="card flex items-center justify-between gap-3 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Add expense</p>
            <p className="mt-1 text-sm text-slate-500">Seeds, fuel, wages and more</p>
          </div>
          {canManage && (
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add
            </button>
          )}
        </div>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        searchPlaceholder="Search expenses…"
        emptyTitle="No expenses yet"
        emptyMessage="Record your first expense — seeds, fertilizer, fuel, wages…"
        filters={
          <>
            <Select aria-label="Filter by category" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} options={CATEGORIES} placeholder="All categories" />
            <Input aria-label="Filter by month" type="month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="w-auto" />
          </>
        }
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit expense' : 'Add expense'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="exp-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add expense'}
            </button>
          </>
        }
      >
        <form id="exp-form" onSubmit={submit} noValidate className="space-y-4">
          <ErrorAlert message={formErrors.general} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="x-cat" error={formErrors.category} required>
              <Select id="x-cat" value={form.category} invalid={!!formErrors.category} onChange={set('category')} options={CATEGORIES} placeholder="" />
            </Field>
            <Field label="Amount" htmlFor="x-amount" error={formErrors.amount} required>
              <Input id="x-amount" type="number" min="0" step="0.01" value={form.amount} invalid={!!formErrors.amount} onChange={set('amount')} placeholder="1500" />
            </Field>
            <Field label="Date" htmlFor="x-date" error={formErrors.date} required>
              <Input id="x-date" type="date" value={form.date} invalid={!!formErrors.date} onChange={set('date')} />
            </Field>
            <Field label="Field (optional)" htmlFor="x-field">
              <Select id="x-field" value={form.field} onChange={set('field')} options={fields.map((f) => ({ value: f._id, label: f.name }))} placeholder="Not linked" />
            </Field>
            <Field label="Crop (optional)" htmlFor="x-crop">
              <Select id="x-crop" value={form.crop} onChange={set('crop')} options={crops.map((c) => ({ value: c._id, label: c.name }))} placeholder="Not linked" />
            </Field>
          </div>
          <Field label="Description" htmlFor="x-desc" error={formErrors.description} required>
            <Textarea id="x-desc" value={form.description} invalid={!!formErrors.description} onChange={set('description')} placeholder="e.g. Diesel for the irrigation pump" />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this expense?"
        message={toDelete ? `“${toDelete.description}” (${fmtMoney(toDelete.amount)}) will be permanently removed.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
