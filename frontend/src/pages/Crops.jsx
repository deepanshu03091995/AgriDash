import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import client, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import { Field, Input, Select, Textarea } from '../components/Form.jsx';
import { Badge, ConfirmDialog, ErrorAlert } from '../components/ui.jsx';
import { daysUntil, fmtDate, fmtNumber } from '../utils/format.js';

const GROWTH_STAGES = ['Seed', 'Germination', 'Vegetative', 'Flowering', 'Fruiting', 'Ripening', 'Harvested', 'Failed'];
const STATUSES = ['Planned', 'Growing', 'Ready', 'Harvested', 'Failed'];

const today = () => new Date().toISOString().slice(0, 10);
const in90 = () => new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);

const EMPTY = {
  name: '', variety: '', field: '', plantingDate: today(), expectedHarvestDate: in90(),
  actualHarvestDate: '', growthStage: 'Seed', status: 'Planned',
  areaPlantedHectares: '', expectedYieldKg: '', actualYieldKg: '', salePricePerKg: '', notes: '',
};

export default function Crops() {
  const { canManage } = useAuth();
  const [crops, setCrops] = useState([]);
  const [fields, setFields] = useState([]);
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
      const [c, f] = await Promise.all([
        client.get('/crops', { params: { limit: 100, sort: '-plantingDate' } }),
        client.get('/fields', { params: { limit: 100, sort: 'name' } }),
      ]);
      setCrops(c.data.data);
      setFields(f.data.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Failed to load crops.'));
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
    setForm({ ...EMPTY, field: fields[0]?._id || '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name,
      variety: c.variety || '',
      field: c.field?._id || c.field || '',
      plantingDate: c.plantingDate?.slice(0, 10) || '',
      expectedHarvestDate: c.expectedHarvestDate?.slice(0, 10) || '',
      actualHarvestDate: c.actualHarvestDate ? c.actualHarvestDate.slice(0, 10) : '',
      growthStage: c.growthStage,
      status: c.status,
      areaPlantedHectares: c.areaPlantedHectares ?? '',
      expectedYieldKg: c.expectedYieldKg ?? '',
      actualYieldKg: c.actualYieldKg ?? '',
      salePricePerKg: c.salePricePerKg ?? '',
      notes: c.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Crop name is required';
    if (!form.field) errs.field = 'Select a field';
    if (!form.plantingDate) errs.plantingDate = 'Planting date is required';
    if (!form.expectedHarvestDate) errs.expectedHarvestDate = 'Expected harvest date is required';
    if (form.plantingDate && form.expectedHarvestDate && form.expectedHarvestDate < form.plantingDate)
      errs.expectedHarvestDate = 'Cannot be before the planting date';
    for (const k of ['areaPlantedHectares', 'expectedYieldKg', 'actualYieldKg', 'salePricePerKg']) {
      if (form[k] !== '' && (Number.isNaN(Number(form[k])) || Number(form[k]) < 0)) errs[k] = 'Must be a number ≥ 0';
    }
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setFormErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    const num = (v) => (v === '' || v === null ? null : Number(v));
    const payload = {
      ...form,
      areaPlantedHectares: num(form.areaPlantedHectares),
      expectedYieldKg: num(form.expectedYieldKg),
      actualYieldKg: num(form.actualYieldKg),
      salePricePerKg: num(form.salePricePerKg) ?? 0,
      actualHarvestDate: form.actualHarvestDate || null,
    };
    try {
      if (editing) await client.put(`/crops/${editing._id}`, payload);
      else await client.post('/crops', payload);
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormErrors({ general: errorMessage(err, 'Could not save the crop.') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await client.delete(`/crops/${toDelete._id}`);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the crop.'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Crop',
      render: (c) => (
        <div>
          <p className="font-semibold text-slate-800">{c.name}</p>
          <p className="text-xs text-slate-500">{c.variety || '—'} · {c.field?.name || '—'}</p>
        </div>
      ),
      search: (c) => `${c.name} ${c.variety}`,
    },
    { key: 'plantingDate', label: 'Planted', render: (c) => fmtDate(c.plantingDate), search: (c) => fmtDate(c.plantingDate) },
    {
      key: 'expectedHarvestDate',
      label: 'Harvest due',
      render: (c) => {
        const d = daysUntil(c.expectedHarvestDate);
        return (
          <span className={d < 0 ? 'font-semibold text-red-600' : 'text-slate-700'}>
            {fmtDate(c.expectedHarvestDate)}
            {d !== null && d >= 0 && <span className="text-xs text-slate-400"> ({d}d)</span>}
          </span>
        );
      },
    },
    { key: 'growthStage', label: 'Stage', render: (c) => <Badge value={c.growthStage} /> },
    { key: 'status', label: 'Status', render: (c) => <Badge value={c.status} /> },
    {
      key: 'yield',
      label: 'Yield (kg)',
      search: () => '',
      render: (c) => (
        <span className="text-slate-700">
          {c.actualYieldKg != null ? fmtNumber(c.actualYieldKg) : '—'}
          {c.expectedYieldKg ? <span className="text-xs text-slate-400"> / {fmtNumber(c.expectedYieldKg)}</span> : ''}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      search: () => '',
      render: (c) =>
        canManage ? (
          <div className="flex gap-1">
            <button type="button" className="btn-ghost btn-sm" onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`}>
              <Pencil className="h-4 w-4" />
            </button>
            <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50" onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`}>
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">View only</span>
        ),
    },
  ];

  const filtered = statusFilter ? crops.filter((c) => c.status === statusFilter) : crops;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{crops.length} crop{crops.length === 1 ? '' : 's'} tracked</p>
        {canManage && (
          <button type="button" className="btn-primary" onClick={openCreate} disabled={!fields.length}>
            <Plus className="h-4 w-4" /> Add crop
          </button>
        )}
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />
      {!fields.length && !loading && (
        <ErrorAlert message="Add a field first — every crop must be planted in a field." />
      )}

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        searchPlaceholder="Search crops…"
        emptyTitle="No crops yet"
        emptyMessage="Plant your first crop to start tracking growth and yield."
        filters={
          <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} options={STATUSES} placeholder="All statuses" />
        }
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit crop' : 'Add crop'}
        onClose={() => setModalOpen(false)}
        wide
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="crop-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add crop'}
            </button>
          </>
        }
      >
        <form id="crop-form" onSubmit={submit} noValidate className="space-y-4">
          <ErrorAlert message={formErrors.general} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Crop name" htmlFor="c-name" error={formErrors.name} required>
              <Input id="c-name" value={form.name} invalid={!!formErrors.name} onChange={set('name')} placeholder="e.g. Tomato" />
            </Field>
            <Field label="Variety" htmlFor="c-variety">
              <Input id="c-variety" value={form.variety} onChange={set('variety')} placeholder="e.g. Arka Rakshak" />
            </Field>
            <Field label="Field" htmlFor="c-field" error={formErrors.field} required>
              <Select
                id="c-field"
                value={form.field}
                invalid={!!formErrors.field}
                onChange={set('field')}
                options={fields.map((f) => ({ value: f._id, label: `${f.name} (${f.areaHectares} ha)` }))}
                placeholder="Select field"
              />
            </Field>
            <Field label="Area planted (ha)" htmlFor="c-area" error={formErrors.areaPlantedHectares}>
              <Input id="c-area" type="number" min="0" step="0.01" value={form.areaPlantedHectares} invalid={!!formErrors.areaPlantedHectares} onChange={set('areaPlantedHectares')} />
            </Field>
            <Field label="Planting date" htmlFor="c-plant" error={formErrors.plantingDate} required>
              <Input id="c-plant" type="date" value={form.plantingDate} invalid={!!formErrors.plantingDate} onChange={set('plantingDate')} />
            </Field>
            <Field label="Expected harvest" htmlFor="c-exp" error={formErrors.expectedHarvestDate} required>
              <Input id="c-exp" type="date" value={form.expectedHarvestDate} invalid={!!formErrors.expectedHarvestDate} onChange={set('expectedHarvestDate')} />
            </Field>
            <Field label="Actual harvest" htmlFor="c-act">
              <Input id="c-act" type="date" value={form.actualHarvestDate} onChange={set('actualHarvestDate')} />
            </Field>
            <Field label="Growth stage" htmlFor="c-stage">
              <Select id="c-stage" value={form.growthStage} onChange={set('growthStage')} options={GROWTH_STAGES} placeholder="" />
            </Field>
            <Field label="Status" htmlFor="c-status">
              <Select id="c-status" value={form.status} onChange={set('status')} options={STATUSES} placeholder="" />
            </Field>
            <Field label="Expected yield (kg)" htmlFor="c-expkg" error={formErrors.expectedYieldKg}>
              <Input id="c-expkg" type="number" min="0" value={form.expectedYieldKg} invalid={!!formErrors.expectedYieldKg} onChange={set('expectedYieldKg')} />
            </Field>
            <Field label="Actual yield (kg)" htmlFor="c-actkg" error={formErrors.actualYieldKg}>
              <Input id="c-actkg" type="number" min="0" value={form.actualYieldKg} invalid={!!formErrors.actualYieldKg} onChange={set('actualYieldKg')} />
            </Field>
            <Field label="Sale price (per kg)" htmlFor="c-price" error={formErrors.salePricePerKg}>
              <Input id="c-price" type="number" min="0" step="0.01" value={form.salePricePerKg} invalid={!!formErrors.salePricePerKg} onChange={set('salePricePerKg')} />
            </Field>
          </div>
          <Field label="Notes" htmlFor="c-notes">
            <Textarea id="c-notes" value={form.notes} onChange={set('notes')} placeholder="Fertilizer plan, pest notes, variety details…" />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this crop?"
        message={toDelete ? `“${toDelete.name}” and its record will be permanently removed.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
