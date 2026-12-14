export const fmtDate = (d) => {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const fmtMoney = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(+n) ? +n : 0);

export const fmtNumber = (n, digits = 0) =>
  Number.isFinite(+n)
    ? new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits }).format(+n)
    : '—';

export const daysUntil = (d) => {
  if (!d) return null;
  return Math.ceil((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
};

export const toISODate = (d) => {
  const date = d ? new Date(d) : new Date();
  const off = date.getTimezoneOffset();
  return new Date(date.getTime() - off * 60000).toISOString().slice(0, 10);
};

export const CHART_COLORS = [
  '#16a34a',
  '#0ea5e9',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
  '#64748b',
];

export const STATUS_TONES = {
  Active: 'bg-green-100 text-green-800',
  Available: 'bg-green-100 text-green-800',
  Present: 'bg-green-100 text-green-800',
  Completed: 'bg-green-100 text-green-800',
  Harvested: 'bg-green-100 text-green-800',
  Ready: 'bg-green-100 text-green-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  'In Use': 'bg-blue-100 text-blue-800',
  'Half-day': 'bg-amber-100 text-amber-800',
  Fallow: 'bg-amber-100 text-amber-800',
  Preparing: 'bg-amber-100 text-amber-800',
  'On Leave': 'bg-amber-100 text-amber-800',
  Pending: 'bg-amber-100 text-amber-800',
  'Under Maintenance': 'bg-amber-100 text-amber-800',
  Growing: 'bg-emerald-100 text-emerald-800',
  Planned: 'bg-slate-100 text-slate-700',
  Absent: 'bg-red-100 text-red-700',
  Leave: 'bg-red-100 text-red-700',
  Cancelled: 'bg-red-100 text-red-700',
  Failed: 'bg-red-100 text-red-700',
  Retired: 'bg-slate-200 text-slate-600',
  Inactive: 'bg-slate-200 text-slate-600',
  Urgent: 'bg-red-100 text-red-700',
  High: 'bg-orange-100 text-orange-800',
  Medium: 'bg-amber-100 text-amber-800',
  Low: 'bg-slate-100 text-slate-600',
};
