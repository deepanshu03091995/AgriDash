import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, List, Pencil, Plus, Trash2 } from 'lucide-react';
import client, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import DataTable from '../components/DataTable.jsx';
import Modal from '../components/Modal.jsx';
import { Field, Input, Select, Textarea } from '../components/Form.jsx';
import { Badge, ConfirmDialog, ErrorAlert } from '../components/ui.jsx';
import { daysUntil, fmtDate, toISODate } from '../utils/format.js';

const TYPES = ['Planting', 'Irrigation', 'Fertilization', 'Pest Control', 'Harvesting', 'Maintenance', 'Other'];
const STATUSES = ['Pending', 'In Progress', 'Completed', 'Cancelled'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const EMPTY = {
  title: '', type: 'Irrigation', description: '', field: '', crop: '', assignedTo: '',
  dueDate: toISODate(), status: 'Pending', priority: 'Medium', notes: '',
};

const STATUS_DOT = { Pending: 'bg-amber-400', 'In Progress': 'bg-blue-500', Completed: 'bg-green-500', Cancelled: 'bg-slate-300' };

export default function Tasks() {
  const { canManage } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [fields, setFields] = useState([]);
  const [crops, setCrops] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('list');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [dayFilter, setDayFilter] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [t, f, c, w] = await Promise.all([
        client.get('/tasks', { params: { limit: 200, sort: 'dueDate' } }),
        client.get('/fields', { params: { limit: 100, sort: 'name' } }),
        client.get('/crops', { params: { limit: 100, sort: 'name' } }),
        client.get('/workers', { params: { limit: 100, sort: 'name' } }),
      ]);
      setTasks(t.data.data);
      setFields(f.data.data);
      setCrops(c.data.data);
      setWorkers(w.data.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Failed to load tasks.'));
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

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      title: t.title,
      type: t.type,
      description: t.description || '',
      field: t.field?._id || t.field || '',
      crop: t.crop?._id || t.crop || '',
      assignedTo: t.assignedTo?._id || t.assignedTo || '',
      dueDate: t.dueDate ? t.dueDate.slice(0, 10) : toISODate(),
      status: t.status,
      priority: t.priority,
      notes: t.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.dueDate) errs.dueDate = 'Due date is required';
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
      field: form.field || null,
      crop: form.crop || null,
      assignedTo: form.assignedTo || null,
    };
    try {
      if (editing) await client.put(`/tasks/${editing._id}`, payload);
      else await client.post('/tasks', payload);
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormErrors({ general: errorMessage(err, 'Could not save the task.') });
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (task, status) => {
    try {
      await client.patch(`/tasks/${task._id}/status`, { status });
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Could not update the task status.'));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await client.delete(`/tasks/${toDelete._id}`);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the task.'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Task',
      render: (t) => (
        <div>
          <p className="font-semibold text-slate-800">{t.title}</p>
          <p className="max-w-[16rem] truncate text-xs text-slate-500">{t.description || ''}</p>
        </div>
      ),
    },
    { key: 'type', label: 'Type', render: (t) => <Badge value={t.type} /> },
    { key: 'field', label: 'Field', render: (t) => t.field?.name || '—', search: (t) => t.field?.name },
    { key: 'assignedTo', label: 'Assigned to', render: (t) => t.assignedTo?.name || '—', search: (t) => t.assignedTo?.name },
    {
      key: 'dueDate',
      label: 'Due date',
      render: (t) => {
        const d = daysUntil(t.dueDate);
        const overdue = d < 0 && t.status !== 'Completed' && t.status !== 'Cancelled';
        return (
          <span className={overdue ? 'font-semibold text-red-600' : 'text-slate-700'}>
            {fmtDate(t.dueDate)}
            {overdue ? ' (overdue)' : d === 0 ? ' (today)' : ''}
          </span>
        );
      },
    },
    { key: 'priority', label: 'Priority', render: (t) => <Badge value={t.priority} /> },
    {
      key: 'status',
      label: 'Status',
      search: () => '',
      render: (t) => (
        <Select
          aria-label={`Status for ${t.title}`}
          value={t.status}
          onChange={(e) => changeStatus(t, e.target.value)}
          options={STATUSES}
          placeholder=""
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      search: () => '',
      render: (t) =>
        canManage ? (
          <div className="flex gap-1">
            <button type="button" className="btn-ghost btn-sm" onClick={() => openEdit(t)} aria-label={`Edit ${t.title}`}><Pencil className="h-4 w-4" /></button>
            <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50" onClick={() => setToDelete(t)} aria-label={`Delete ${t.title}`}><Trash2 className="h-4 w-4" /></button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (typeFilter && t.type !== typeFilter) return false;
      if (dayFilter && !String(t.dueDate).startsWith(dayFilter)) return false;
      return true;
    });
  }, [tasks, statusFilter, typeFilter, dayFilter]);

  // --- calendar helpers ---
  const tasksByDay = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      const key = String(t.dueDate).slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(t);
    }
    return map;
  }, [tasks]);

  const calCells = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [calMonth]);

  const monthLabel = calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Task views">
          {[
            { id: 'list', label: 'List', icon: List },
            { id: 'calendar', label: 'Calendar', icon: CalendarDays },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={`btn-sm flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold ${
                view === id ? 'bg-primary-600 text-white' : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        {canManage && (
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add task
          </button>
        )}
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {view === 'list' && (
        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          searchPlaceholder="Search tasks…"
          emptyTitle="No tasks found"
          emptyMessage="Schedule planting, irrigation, spraying, harvesting and more."
          filters={
            <>
              <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} options={STATUSES} placeholder="All statuses" />
              <Select aria-label="Filter by type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} options={TYPES} placeholder="All types" />
              {dayFilter && (
                <button type="button" className="btn-secondary btn-sm" onClick={() => setDayFilter('')}>
                  {fmtDate(dayFilter)} ✕
                </button>
              )}
            </>
          }
        />
      )}

      {view === 'calendar' && (
        <div className="card p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">{monthLabel}</h2>
            <div className="flex items-center gap-2">
              <button type="button" className="btn-secondary btn-sm" onClick={() => setCalMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setCalMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
                Today
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setCalMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calCells.map((day, i) => {
              if (!day) return <div key={`empty-${i}`} className="min-h-20 rounded-lg bg-slate-50/60" />;
              const key = toISODate(day);
              const dayTasks = tasksByDay.get(key) || [];
              const isToday = key === toISODate();
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setDayFilter(key);
                    setView('list');
                  }}
                  className={`min-h-20 rounded-lg border p-1.5 text-left align-top transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                    isToday ? 'border-primary-400 bg-primary-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                  aria-label={`${day.toDateString()}, ${dayTasks.length} task${dayTasks.length === 1 ? '' : 's'}`}
                >
                  <span className={`text-xs font-semibold ${isToday ? 'text-primary-700' : 'text-slate-500'}`}>{day.getDate()}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    {dayTasks.slice(0, 4).map((t) => (
                      <span key={t._id} title={`${t.title} (${t.status})`} className={`h-2 w-2 rounded-full ${STATUS_DOT[t.status] || 'bg-slate-300'}`} />
                    ))}
                    {dayTasks.length > 4 && <span className="text-[10px] text-slate-400">+{dayTasks.length - 4}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-400">Click a day to see its tasks in the list view.</p>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit task' : 'Add task'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="task-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add task'}
            </button>
          </>
        }
      >
        <form id="task-form" onSubmit={submit} noValidate className="space-y-4">
          <ErrorAlert message={formErrors.general} />
          <Field label="Title" htmlFor="t-title" error={formErrors.title} required>
            <Input id="t-title" value={form.title} invalid={!!formErrors.title} onChange={set('title')} placeholder="e.g. Irrigate tomato plot" />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Type" htmlFor="t-type">
              <Select id="t-type" value={form.type} onChange={set('type')} options={TYPES} placeholder="" />
            </Field>
            <Field label="Priority" htmlFor="t-prio">
              <Select id="t-prio" value={form.priority} onChange={set('priority')} options={PRIORITIES} placeholder="" />
            </Field>
            <Field label="Status" htmlFor="t-status">
              <Select id="t-status" value={form.status} onChange={set('status')} options={STATUSES} placeholder="" />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Due date" htmlFor="t-due" error={formErrors.dueDate} required>
              <Input id="t-due" type="date" value={form.dueDate} invalid={!!formErrors.dueDate} onChange={set('dueDate')} />
            </Field>
            <Field label="Assigned to" htmlFor="t-assigned">
              <Select id="t-assigned" value={form.assignedTo} onChange={set('assignedTo')} options={workers.map((w) => ({ value: w._id, label: w.name }))} placeholder="Unassigned" />
            </Field>
            <Field label="Field" htmlFor="t-field">
              <Select id="t-field" value={form.field} onChange={set('field')} options={fields.map((f) => ({ value: f._id, label: f.name }))} placeholder="No field" />
            </Field>
            <Field label="Crop" htmlFor="t-crop">
              <Select id="t-crop" value={form.crop} onChange={set('crop')} options={crops.map((c) => ({ value: c._id, label: c.name }))} placeholder="No crop" />
            </Field>
          </div>
          <Field label="Description" htmlFor="t-desc">
            <Textarea id="t-desc" value={form.description} onChange={set('description')} placeholder="Details, quantities, notes…" />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this task?"
        message={toDelete ? `“${toDelete.title}” will be permanently removed.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
