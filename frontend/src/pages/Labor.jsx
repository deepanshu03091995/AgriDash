import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, UserCheck } from 'lucide-react';
import client, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import { Field, Input, Select, Textarea } from '../components/Form.jsx';
import { Badge, ConfirmDialog, ErrorAlert } from '../components/ui.jsx';
import { fmtDate, fmtMoney, toISODate } from '../utils/format.js';

const WORKER_STATUSES = ['Active', 'On Leave', 'Inactive'];
const ATTENDANCE_STATUSES = ['Present', 'Half-day', 'Absent', 'Leave'];

const EMPTY_WORKER = { name: '', position: 'Farm Worker', phone: '', email: '', wagePerDay: '', hireDate: toISODate(), status: 'Active', notes: '' };
const EMPTY_ATT = { worker: '', date: toISODate(), status: 'Present', hours: 8, notes: '' };

export default function Labor() {
  const { canManage } = useAuth();
  const [tab, setTab] = useState('workers');
  const [workers, setWorkers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [workerModal, setWorkerModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_WORKER);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [attForm, setAttForm] = useState(EMPTY_ATT);
  const [attErrors, setAttErrors] = useState({});
  const [attSaving, setAttSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [w, a] = await Promise.all([
        client.get('/workers', { params: { limit: 100, sort: 'name' } }),
        client.get('/workers/attendance/all', { params: { limit: 60 } }),
      ]);
      setWorkers(w.data.data);
      setAttendance(a.data.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Failed to load labor data.'));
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
    setForm(EMPTY_WORKER);
    setFormErrors({});
    setWorkerModal(true);
  };

  const openEdit = (w) => {
    setEditing(w);
    setForm({
      name: w.name,
      position: w.position || '',
      phone: w.phone || '',
      email: w.email || '',
      wagePerDay: w.wagePerDay,
      hireDate: w.hireDate ? w.hireDate.slice(0, 10) : toISODate(),
      status: w.status,
      notes: w.notes || '',
    });
    setFormErrors({});
    setWorkerModal(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    const wage = Number(form.wagePerDay);
    if (form.wagePerDay === '' || Number.isNaN(wage) || wage < 0) errs.wagePerDay = 'Enter a valid daily wage';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email';
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setFormErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    const payload = { ...form, wagePerDay: Number(form.wagePerDay) };
    try {
      if (editing) await client.put(`/workers/${editing._id}`, payload);
      else await client.post('/workers', payload);
      setWorkerModal(false);
      await load();
    } catch (err) {
      setFormErrors({ general: errorMessage(err, 'Could not save the worker.') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await client.delete(`/workers/${toDelete._id}`);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the worker.'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const submitAttendance = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!attForm.worker) errs.worker = 'Select a worker';
    if (!attForm.date) errs.date = 'Pick a date';
    const hours = Number(attForm.hours);
    if (Number.isNaN(hours) || hours < 0 || hours > 24) errs.hours = '0–24 hours';
    setAttErrors(errs);
    if (Object.keys(errs).length) return;
    setAttSaving(true);
    try {
      await client.post(`/workers/${attForm.worker}/attendance`, {
        date: attForm.date,
        status: attForm.status,
        hours,
        notes: attForm.notes,
      });
      setAttForm((f) => ({ ...EMPTY_ATT, worker: f.worker, date: toISODate() }));
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Could not save attendance.'));
    } finally {
      setAttSaving(false);
    }
  };

  const workerColumns = [
    { key: 'name', label: 'Worker', render: (w) => (
        <div>
          <p className="font-semibold text-slate-800">{w.name}</p>
          <p className="text-xs text-slate-500">{w.position}</p>
        </div>
      ) },
    { key: 'phone', label: 'Phone', render: (w) => w.phone || '—' },
    { key: 'wagePerDay', label: 'Wage / day', render: (w) => fmtMoney(w.wagePerDay), search: (w) => `${w.wagePerDay}` },
    { key: 'hireDate', label: 'Hired', render: (w) => fmtDate(w.hireDate) },
    { key: 'status', label: 'Status', render: (w) => <Badge value={w.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      search: () => '',
      render: (w) =>
        canManage ? (
          <div className="flex gap-1">
            <button type="button" className="btn-ghost btn-sm" onClick={() => openEdit(w)} aria-label={`Edit ${w.name}`}><Pencil className="h-4 w-4" /></button>
            <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50" onClick={() => setToDelete(w)} aria-label={`Delete ${w.name}`}><Trash2 className="h-4 w-4" /></button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">View only</span>
        ),
    },
  ];

  const attendanceColumns = [
    { key: 'date', label: 'Date', render: (a) => fmtDate(a.date), search: (a) => fmtDate(a.date) },
    { key: 'worker', label: 'Worker', render: (a) => a.worker?.name || '—', search: (a) => a.worker?.name },
    { key: 'status', label: 'Status', render: (a) => <Badge value={a.status} /> },
    { key: 'hours', label: 'Hours', render: (a) => a.hours },
    { key: 'notes', label: 'Notes', render: (a) => a.notes || '—' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Labor sections">
          {[
            { id: 'workers', label: 'Workers' },
            { id: 'attendance', label: 'Attendance' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`btn-sm rounded-lg px-4 py-2 text-sm font-semibold ${
                tab === t.id ? 'bg-primary-600 text-white' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {canManage && tab === 'workers' && (
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add worker
          </button>
        )}
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {tab === 'workers' ? (
        <DataTable
          columns={workerColumns}
          data={workers}
          loading={loading}
          searchPlaceholder="Search workers…"
          emptyTitle="No workers yet"
          emptyMessage="Add your farm workers to track wages and attendance."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {canManage && (
            <form onSubmit={submitAttendance} noValidate className="card h-fit space-y-4 p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
                <UserCheck className="h-4 w-4" /> Mark attendance
              </h2>
              <Field label="Worker" htmlFor="a-worker" error={attErrors.worker} required>
                <Select
                  id="a-worker"
                  value={attForm.worker}
                  invalid={!!attErrors.worker}
                  onChange={(e) => setAttForm((f) => ({ ...f, worker: e.target.value }))}
                  options={workers.filter((w) => w.status === 'Active').map((w) => ({ value: w._id, label: w.name }))}
                  placeholder="Select worker"
                />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Date" htmlFor="a-date" error={attErrors.date} required>
                  <Input id="a-date" type="date" value={attForm.date} invalid={!!attErrors.date} onChange={(e) => setAttForm((f) => ({ ...f, date: e.target.value }))} />
                </Field>
                <Field label="Status" htmlFor="a-status">
                  <Select id="a-status" value={attForm.status} onChange={(e) => setAttForm((f) => ({ ...f, status: e.target.value }))} options={ATTENDANCE_STATUSES} placeholder="" />
                </Field>
              </div>
              <Field label="Hours worked" htmlFor="a-hours" error={attErrors.hours}>
                <Input id="a-hours" type="number" min="0" max="24" step="0.5" value={attForm.hours} invalid={!!attErrors.hours} onChange={(e) => setAttForm((f) => ({ ...f, hours: e.target.value }))} />
              </Field>
              <Field label="Notes" htmlFor="a-notes">
                <Input id="a-notes" value={attForm.notes} onChange={(e) => setAttForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Optional" />
              </Field>
              <button type="submit" className="btn-primary w-full" disabled={attSaving || !workers.length}>
                {attSaving ? 'Saving…' : 'Save attendance'}
              </button>
            </form>
          )}
          <div className={canManage ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <DataTable
              columns={attendanceColumns}
              data={attendance}
              loading={loading}
              searchPlaceholder="Search attendance…"
              emptyTitle="No attendance records"
              emptyMessage="Mark a worker present to start the record."
            />
          </div>
        </div>
      )}

      <Modal
        open={workerModal}
        title={editing ? 'Edit worker' : 'Add worker'}
        onClose={() => setWorkerModal(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setWorkerModal(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="worker-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add worker'}
            </button>
          </>
        }
      >
        <form id="worker-form" onSubmit={submit} noValidate className="space-y-4">
          <ErrorAlert message={formErrors.general} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="w-name" error={formErrors.name} required>
              <Input id="w-name" value={form.name} invalid={!!formErrors.name} onChange={set('name')} placeholder="e.g. Ravi Kumar" />
            </Field>
            <Field label="Position / role" htmlFor="w-pos">
              <Input id="w-pos" value={form.position} onChange={set('position')} placeholder="e.g. Field Supervisor" />
            </Field>
            <Field label="Phone" htmlFor="w-phone">
              <Input id="w-phone" value={form.phone} onChange={set('phone')} placeholder="+91 …" />
            </Field>
            <Field label="Email" htmlFor="w-email" error={formErrors.email}>
              <Input id="w-email" type="email" value={form.email} invalid={!!formErrors.email} onChange={set('email')} placeholder="optional" />
            </Field>
            <Field label="Daily wage" htmlFor="w-wage" error={formErrors.wagePerDay} required>
              <Input id="w-wage" type="number" min="0" step="0.01" value={form.wagePerDay} invalid={!!formErrors.wagePerDay} onChange={set('wagePerDay')} placeholder="650" />
            </Field>
            <Field label="Hire date" htmlFor="w-hire">
              <Input id="w-hire" type="date" value={form.hireDate} onChange={set('hireDate')} />
            </Field>
            <Field label="Status" htmlFor="w-status">
              <Select id="w-status" value={form.status} onChange={set('status')} options={WORKER_STATUSES} placeholder="" />
            </Field>
          </div>
          <Field label="Notes" htmlFor="w-notes">
            <Textarea id="w-notes" value={form.notes} onChange={set('notes')} placeholder="Skills, shift, etc." />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this worker?"
        message={toDelete ? `“${toDelete.name}” will be removed. Their attendance history stays in the records.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
