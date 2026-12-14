import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Map, Receipt, Sprout, Tractor, Users, Wallet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import client, { errorMessage } from '../api/client.js';
import { Badge, EmptyState, ErrorAlert, Spinner, StatCard } from '../components/ui.jsx';
import { CHART_COLORS, daysUntil, fmtDate, fmtMoney, fmtNumber } from '../utils/format.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .get('/dashboard/overview')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, 'Could not load the dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-10 w-10 text-primary-600" />
      </div>
    );
  }

  if (error) return <ErrorAlert message={error} />;
  if (!data) return null;

  const { totals } = data;

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Map} label="Total Fields" value={totals.fields} subtext={`${totals.activeFields} active`} tone="bg-green-100 text-green-700" />
        <StatCard icon={Sprout} label="Active Crops" value={totals.activeCrops} subtext="planted & growing" tone="bg-lime-100 text-lime-700" />
        <StatCard icon={Users} label="Workers" value={totals.workers} subtext={`${totals.activeWorkers} active`} tone="bg-sky-100 text-sky-700" />
        <StatCard
          icon={Wallet}
          label="Expenses This Month"
          value={fmtMoney(totals.monthlyExpenses)}
          subtext="all categories"
          tone="bg-amber-100 text-amber-700"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">Monthly expenses (last 6 months)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthlyExpenses} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" tickFormatter={(v) => fmtNumber(v)} />
                <Tooltip formatter={(v) => fmtMoney(v)} />
                <Line type="monotone" dataKey="total" name="Expenses" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">Expenses by category</h2>
          <div className="h-64">
            {data.expensesByCategory.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.expensesByCategory} dataKey="total" nameKey="category" innerRadius={45} outerRadius={80} paddingAngle={2}>
                    {data.expensesByCategory.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, name) => [fmtMoney(v), name]} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No expenses yet" message="Record an expense to see the breakdown." />
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming tasks */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
              <CalendarCheck className="h-4 w-4" /> Upcoming tasks
            </h2>
            <Link to="/tasks" className="text-xs font-semibold text-primary-700 hover:underline">
              View all
            </Link>
          </div>
          {data.upcomingTasks.length ? (
            <ul className="divide-y divide-slate-100">
              {data.upcomingTasks.map((t) => {
                const d = daysUntil(t.dueDate);
                return (
                  <li key={t._id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-800">{t.title}</p>
                      <Badge value={t.priority} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {fmtDate(t.dueDate)} · {d < 0 ? 'overdue' : d === 0 ? 'today' : `in ${d}d`}
                      {t.field ? ` · ${t.field.name}` : ''}
                      {t.assignedTo ? ` · ${t.assignedTo.name}` : ''}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No open tasks" message="Everything is on track." />
          )}
        </div>

        {/* Upcoming harvests */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
              <Sprout className="h-4 w-4" /> Harvest schedule (30 days)
            </h2>
            <Link to="/crops" className="text-xs font-semibold text-primary-700 hover:underline">
              View all
            </Link>
          </div>
          {data.upcomingHarvests.length ? (
            <ul className="divide-y divide-slate-100">
              {data.upcomingHarvests.map((c) => (
                <li key={c._id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {c.name}
                      {c.variety ? ` · ${c.variety}` : ''}
                    </p>
                    <Badge value={c.growthStage} />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {fmtDate(c.expectedHarvestDate)} ({daysUntil(c.expectedHarvestDate)}d) · {c.field?.name}
                    {c.expectedYieldKg ? ` · ~${fmtNumber(c.expectedYieldKg)} kg` : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No harvests due" message="No crops are expected in the next 30 days." />
          )}
        </div>

        {/* Crops by stage */}
        <div className="card p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">Crops by growth stage</h2>
          <div className="h-56">
            {data.cropsByStage.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.cropsByStage} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis type="category" dataKey="stage" width={90} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Bar dataKey="count" name="Crops" fill="#22c55e" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No crops yet" message="Add a crop to start tracking growth." />
            )}
          </div>
        </div>
      </div>

      {/* Recent expenses */}
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
            <Receipt className="h-4 w-4" /> Recent expenses
          </h2>
          <Link to="/expenses" className="text-xs font-semibold text-primary-700 hover:underline">
            View all
          </Link>
        </div>
        {data.recentExpenses.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">Date</th>
                  <th className="th">Category</th>
                  <th className="th">Description</th>
                  <th className="th">Field / Crop</th>
                  <th className="th text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentExpenses.map((e) => (
                  <tr key={e._id}>
                    <td className="td">{fmtDate(e.date)}</td>
                    <td className="td">
                      <Badge value={e.category} />
                    </td>
                    <td className="td max-w-xs truncate" title={e.description}>
                      {e.description}
                    </td>
                    <td className="td text-slate-500">
                      {[e.field?.name, e.crop?.name].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="td text-right font-semibold text-slate-800">{fmtMoney(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No expenses recorded" message="Add your first expense to track spending." />
        )}
      </div>

      <p className="flex items-center gap-2 text-xs text-slate-400">
        <Tractor className="h-3.5 w-3.5" aria-hidden="true" />
        {totals.equipmentAvailable} of your equipment items are currently available.
      </p>
    </div>
  );
}
