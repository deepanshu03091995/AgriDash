import { useEffect, useState } from 'react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import client, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import { Field, Input, Select, Textarea } from '../components/Form.jsx';
import { Badge, ConfirmDialog, ErrorAlert } from '../components/ui.jsx';
import { fmtNumber } from '../utils/format.js';

const SOIL_TYPES = ['Loamy', 'Clay', 'Sandy', 'Silty', 'Peaty', 'Chalky', 'Alluvial', 'Other'];
const IRRIGATION_TYPES = ['Drip', 'Sprinkler', 'Flood', 'Center Pivot', 'Rain-fed', 'None', 'Other'];
const STATUSES = ['Active', 'Fallow', 'Preparing', 'Retired'];

const EMPTY = { name: '', location: '', areaHectares: '', soilType: 'Loamy', irrigationType: 'Rain-fed', status: 'Active', notes: '' };

export default function Fields() {
  const { canManage } = useAuth();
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
      const res = await client.get('/fields', { params: { limit: 100, sort: 'name' } });
      setFields(res.data.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Failed to load fields.'));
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

  const openEdit = (f) => {
    setEditing(f);
    setForm({
      name: f.name,
      location: f.location,
      areaHectares: f.areaHectares,
      soilType: f.soilType,
      irrigationType: f.irrigationType,
      status: f.status,
      notes: f.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.location.trim()) errs.location = 'Location is required';
    const area = Number(form.areaHectares);
    if (!form.areaHectares || Number.isNaN(area) || area <= 0) errs.areaHectares = 'Enter a valid area in hectares';
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setFormErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    const payload = { ...form, areaHectares: Number(form.areaHectares) };
    try {
      if (editing) await client.put(`/fields/${editing._id}`, payload);
      else await client.post('/fields', payload);
      setModalOpen(false);
      await load();
    } catch (err) {
      const msg = errorMessage(err, 'Could not save the field.');
      setFormErrors({ general: msg });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await client.delete(`/fields/${toDelete._id}`);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the field.'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Field',
      render: (f) => (
        <div>
          <p className="font-semibold text-slate-800">{f.name}</p>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {f.location}
          </p>
        </div>
      ),
    },
    { key: 'areaHectares', label: 'Area', render: (f) => `${fmtNumber(f.areaHectares, 2)} ha`, search: (f) => `${f.areaHectares} ha` },
    { key: 'soilType', label: 'Soil', render: (f) => <Badge value={f.soilType} /> },
    { key: 'irrigationType', label: 'Irrigation', render: (f) => <span className="text-slate-600">{f.irrigationType}</span> },
    { key: 'status', label: 'Status', render: (f) => <Badge value={f.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      search: () => '',
      render: (f) =>
        canManage ? (
          <div className="flex gap-1">
            <button type="button" className="btn-ghost btn-sm" onClick={() => openEdit(f)} aria-label={`Edit ${f.name}`}>
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm text-red-600 hover:bg-red-50"
              onClick={() => setToDelete(f)}
              aria-label={`Delete ${f.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">View only</span>
        ),
    },
  ];

  const filtered = statusFilter ? fields.filter((f) => f.status === statusFilter) : fields;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {fields.length} field{fields.length === 1 ? '' : 's'} · {fmtNumber(fields.reduce((s, f) => s + (f.areaHectares || 0), 0), 2)} ha total
        </p>
        {canManage && (
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add field
          </button>
        )}
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        searchPlaceholder="Search fields…"
        emptyTitle="No fields yet"
        emptyMessage="Add your first field to start tracking your land."
        filters={
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={STATUSES}
            placeholder="All statuses"
          />
        }
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit field' : 'Add field'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="field-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add field'}
            </button>
          </>
        }
      >
        <form id="field-form" onSubmit={submit} noValidate className="space-y-4">
          <ErrorAlert message={formErrors.general} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Field name" htmlFor="f-name" error={formErrors.name} required>
              <Input id="f-name" value={form.name} invalid={!!formErrors.name} onChange={set('name')} placeholder="e.g. North Field" />
            </Field>
            <Field label="Area (hectares)" htmlFor="f-area" error={formErrors.areaHectares} required>
              <Input id="f-area" type="number" min="0" step="0.01" value={form.areaHectares} invalid={!!formErrors.areaHectares} onChange={set('areaHectares')} placeholder="4.5" />
            </Field>
          </div>
          <Field label="Location" htmlFor="f-location" error={formErrors.location} required>
            <Input id="f-location" value={form.location} invalid={!!formErrors.location} onChange={set('location')} placeholder="e.g. Village Road, North Block" />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Soil type" htmlFor="f-soil">
              <Select id="f-soil" value={form.soilType} onChange={set('soilType')} options={SOIL_TYPES} placeholder="" />
            </Field>
            <Field label="Irrigation" htmlFor="f-irr">
              <Select id="f-irr" value={form.irrigationType} onChange={set('irrigationType')} options={IRRIGATION_TYPES} placeholder="" />
            </Field>
            <Field label="Status" htmlFor="f-status">
              <Select id="f-status" value={form.status} onChange={set('status')} options={STATUSES} placeholder="" />
            </Field>
          </div>
          <Field label="Notes" htmlFor="f-notes">
            <Textarea id="f-notes" value={form.notes} onChange={set('notes')} placeholder="Anything worth remembering about this field…" />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this field?"
        message={toDelete ? `“${toDelete.name}” will be permanently removed. Crops linked to it will keep their history but lose the field reference.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
