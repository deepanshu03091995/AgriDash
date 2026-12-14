import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Wrench } from 'lucide-react';
import client, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import { Field, Input, Select, Textarea } from '../components/Form.jsx';
import { Badge, ConfirmDialog, ErrorAlert } from '../components/ui.jsx';
import { daysUntil, fmtDate, fmtNumber } from '../utils/format.js';

const TYPES = ['Tractor', 'Harvester', 'Plough', 'Sprayer', 'Seeder', 'Irrigation Pump', 'Trailer', 'Mower', 'Other'];
const STATUSES = ['Available', 'In Use', 'Under Maintenance', 'Retired'];

const EMPTY = {
  name: '', type: 'Tractor', serialNumber: '', purchaseDate: '',
  status: 'Available', lastMaintenanceDate: '', nextMaintenanceDate: '', fuelUsedLiters: 0, notes: '',
};

export default function Equipment() {
  const { canManage } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await client.get('/equipment', { params: { limit: 100, sort: 'name' } });
      setItems(res.data.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Failed to load equipment.'));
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

  const openEdit = (eq) => {
    setEditing(eq);
    setForm({
      name: eq.name,
      type: eq.type,
      serialNumber: eq.serialNumber || '',
      purchaseDate: eq.purchaseDate ? eq.purchaseDate.slice(0, 10) : '',
      status: eq.status,
      lastMaintenanceDate: eq.lastMaintenanceDate ? eq.lastMaintenanceDate.slice(0, 10) : '',
      nextMaintenanceDate: eq.nextMaintenanceDate ? eq.nextMaintenanceDate.slice(0, 10) : '',
      fuelUsedLiters: eq.fuelUsedLiters ?? 0,
      notes: eq.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!TYPES.includes(form.type)) errs.type = 'Pick a type';
    const fuel = Number(form.fuelUsedLiters);
    if (Number.isNaN(fuel) || fuel < 0) errs.fuelUsedLiters = 'Must be 0 or more';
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
      fuelUsedLiters: Number(form.fuelUsedLiters) || 0,
      purchaseDate: form.purchaseDate || null,
      lastMaintenanceDate: form.lastMaintenanceDate || null,
      nextMaintenanceDate: form.nextMaintenanceDate || null,
    };
    try {
      if (editing) await client.put(`/equipment/${editing._id}`, payload);
      else await client.post('/equipment', payload);
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormErrors({ general: errorMessage(err, 'Could not save the equipment.') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await client.delete(`/equipment/${toDelete._id}`);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the equipment.'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Equipment',
      render: (e) => (
        <div>
          <p className="font-semibold text-slate-800">{e.name}</p>
          <p className="text-xs text-slate-500">{e.serialNumber || e.type}</p>
        </div>
      ),
    },
    { key: 'type', label: 'Type', render: (e) => <Badge value={e.type} /> },
    { key: 'status', label: 'Status', render: (e) => <Badge value={e.status} /> },
    {
      key: 'nextMaintenanceDate',
      label: 'Next maintenance',
      render: (e) => {
        if (!e.nextMaintenanceDate) return '—';
        const d = daysUntil(e.nextMaintenanceDate);
        return (
          <span className={d < 0 ? 'flex items-center gap-1 font-semibold text-red-600' : 'text-slate-700'}>
            {d < 0 && <Wrench className="h-3.5 w-3.5" aria-hidden="true" />}
            {fmtDate(e.nextMaintenanceDate)} {d < 0 ? `(overdue ${-d}d)` : d === 0 ? '(today)' : `(${d}d)`}
          </span>
        );
      },
    },
    { key: 'lastMaintenanceDate', label: 'Last service', render: (e) => fmtDate(e.lastMaintenanceDate) },
    { key: 'fuelUsedLiters', label: 'Fuel (L)', render: (e) => fmtNumber(e.fuelUsedLiters, 1) },
    {
      key: 'actions',
      label: 'Actions',
      search: () => '',
      render: (e) =>
        canManage ? (
          <div className="flex gap-1">
            <button type="button" className="btn-ghost btn-sm" onClick={() => openEdit(e)} aria-label={`Edit ${e.name}`}><Pencil className="h-4 w-4" /></button>
            <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50" onClick={() => setToDelete(e)} aria-label={`Delete ${e.name}`}><Trash2 className="h-4 w-4" /></button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">View only</span>
        ),
    },
  ];

  const filtered = statusFilter ? items.filter((e) => e.status === statusFilter) : items;
  const overdue = items.filter((e) => e.nextMaintenanceDate && daysUntil(e.nextMaintenanceDate) < 0).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {items.length} item{items.length === 1 ? '' : 's'}
          {overdue > 0 && <span className="ml-2 font-semibold text-red-600">· {overdue} maintenance overdue</span>}
        </p>
        {canManage && (
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add equipment
          </button>
        )}
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        searchPlaceholder="Search equipment…"
        emptyTitle="No equipment yet"
        emptyMessage="Register your machinery to track maintenance and fuel."
        filters={
          <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} options={STATUSES} placeholder="All statuses" />
        }
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit equipment' : 'Add equipment'}
        onClose={() => setModalOpen(false)}
        wide
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="eq-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add equipment'}
            </button>
          </>
        }
      >
        <form id="eq-form" onSubmit={submit} noValidate className="space-y-4">
          <ErrorAlert message={formErrors.general} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="e-name" error={formErrors.name} required>
              <Input id="e-name" value={form.name} invalid={!!formErrors.name} onChange={set('name')} placeholder="e.g. John Deere 5050D" />
            </Field>
            <Field label="Type" htmlFor="e-type" error={formErrors.type} required>
              <Select id="e-type" value={form.type} invalid={!!formErrors.type} onChange={set('type')} options={TYPES} placeholder="" />
            </Field>
            <Field label="Serial number" htmlFor="e-serial">
              <Input id="e-serial" value={form.serialNumber} onChange={set('serialNumber')} />
            </Field>
            <Field label="Purchase date" htmlFor="e-purchase">
              <Input id="e-purchase" type="date" value={form.purchaseDate} onChange={set('purchaseDate')} />
            </Field>
            <Field label="Status" htmlFor="e-status">
              <Select id="e-status" value={form.status} onChange={set('status')} options={STATUSES} placeholder="" />
            </Field>
            <Field label="Fuel used (liters)" htmlFor="e-fuel" error={formErrors.fuelUsedLiters}>
              <Input id="e-fuel" type="number" min="0" step="0.1" value={form.fuelUsedLiters} invalid={!!formErrors.fuelUsedLiters} onChange={set('fuelUsedLiters')} />
            </Field>
            <Field label="Last maintenance" htmlFor="e-last">
              <Input id="e-last" type="date" value={form.lastMaintenanceDate} onChange={set('lastMaintenanceDate')} />
            </Field>
            <Field label="Next maintenance due" htmlFor="e-next">
              <Input id="e-next" type="date" value={form.nextMaintenanceDate} onChange={set('nextMaintenanceDate')} />
            </Field>
          </div>
          <Field label="Notes" htmlFor="e-notes">
            <Textarea id="e-notes" value={form.notes} onChange={set('notes')} placeholder="Service history, issues…" />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this equipment?"
        message={toDelete ? `“${toDelete.name}” will be permanently removed.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
