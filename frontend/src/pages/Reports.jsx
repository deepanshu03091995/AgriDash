import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, RefreshCw } from 'lucide-react';
import client, { errorMessage } from '../api/client.js';
import { EmptyState, ErrorAlert, Spinner, StatCard } from '../components/ui.jsx';
import { Input } from '../components/Form.jsx';
import { fmtMoney, fmtNumber, toISODate } from '../utils/format.js';

const sixMonthsAgoISO = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 6);
  return toISODate(d);
};

function ChartCard({ title, children, loading, empty }) {
  return (
    <div className="card p-5">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
        <BarChart3 className="h-4 w-4" aria-hidden="true" />
        {title}
      </h2>
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-8 w-8 text-primary-600" />
        </div>
      ) : empty ? (
        <div className="h-64">
          <EmptyState title="No data in this range" message="Try widening the date range." />
        </div>
      ) : (
        <div className="h-64">{children}</div>
      )}
    </div>
  );
}

export default function Reports() {
  const [from, setFrom] = useState(sixMonthsAgoISO());
  const [to, setTo] = useState(toISODate());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cropProd, setCropProd] = useState([]);
  const [fieldPerf, setFieldPerf] = useState([]);
  const [labor, setLabor] = useState(null);
  const [pl, setPl] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = { from, to };
    try {
      const [cp, fp, lc, p] = await Promise.all([
        client.get('/reports/crop-production'),
        client.get('/reports/field-performance'),
        client.get('/reports/labor-costs', { params }),
        client.get('/reports/profit-loss', { params }),
      ]);
      setCropProd(cp.data.data);
      setFieldPerf(fp.data.data);
      setLabor(lc.data.data);
      setPl(p.data.data);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load reports.'));
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div>
          <label htmlFor="r-from" className="label">From</label>
          <Input id="r-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label htmlFor="r-to" className="label">To</label>
          <Input id="r-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button type="button" className="btn-primary" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
        <p className="text-xs text-slate-400">Labor costs and profit/loss use this range; crop and field reports cover all records.</p>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {pl && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard icon={BarChart3} label="Revenue" value={fmtMoney(pl.totals.revenue)} subtext="harvested crops × sale price" tone="bg-green-100 text-green-700" />
          <StatCard icon={BarChart3} label="Expenses" value={fmtMoney(pl.totals.expense)} subtext="in selected range" tone="bg-amber-100 text-amber-700" />
          <StatCard
            icon={BarChart3}
            label="Profit / Loss"
            value={fmtMoney(pl.totals.profit)}
            subtext={pl.totals.profit >= 0 ? 'the farm is in profit' : 'the farm is at a loss'}
            tone={pl.totals.profit >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ChartCard title="Crop-wise production" loading={loading} empty={!cropProd.length}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cropProd} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="crop" tick={{ fontSize: 11 }} stroke="#94a3b8" interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" tickFormatter={(v) => fmtNumber(v)} />
              <Tooltip formatter={(v, name) => [name === 'totalYieldKg' ? `${fmtNumber(v)} kg` : fmtMoney(v), name === 'totalYieldKg' ? 'Yield' : 'Revenue']} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="totalYieldKg" name="Yield (kg)" fill="#16a34a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="revenue" name="Revenue" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Field-wise performance" loading={loading} empty={!fieldPerf.length}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fieldPerf} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="field" tick={{ fontSize: 11 }} stroke="#94a3b8" interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <Tooltip formatter={(v, name) => [name === 'totalYieldKg' ? `${fmtNumber(v)} kg` : fmtMoney(v), name === 'totalYieldKg' ? 'Yield' : 'Expenses']} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="totalYieldKg" name="Yield (kg)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title={`Labor costs ${labor ? `(total ${fmtMoney(labor.total)})` : ''}`} loading={loading} empty={!labor?.monthly.length}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={labor?.monthly || []} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" tickFormatter={(v) => fmtNumber(v)} />
              <Tooltip formatter={(v, name) => [name === 'cost' ? fmtMoney(v) : fmtNumber(v, 1), name === 'cost' ? 'Cost' : 'Work days']} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="cost" name="Cost" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="days" name="Work days" fill="#14b8a6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Profit / loss per month" loading={loading} empty={!pl?.monthly.length}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={pl?.monthly || []} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" tickFormatter={(v) => fmtNumber(v)} />
              <Tooltip formatter={(v) => fmtMoney(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="revenue" name="Revenue" fill="#16a34a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="profit" name="Profit" stroke="#0ea5e9" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Detail tables */}
      {!loading && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="card overflow-hidden">
            <h2 className="border-b border-slate-200/70 p-4 text-sm font-bold uppercase tracking-wide text-slate-500">Crop production detail</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="th">Crop</th>
                    <th className="th">Plots</th>
                    <th className="th">Harvested</th>
                    <th className="th">Yield (kg)</th>
                    <th className="th">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {cropProd.map((r) => (
                    <tr key={r.crop}>
                      <td className="td font-semibold">{r.crop}</td>
                      <td className="td">{r.crops}</td>
                      <td className="td">{r.harvested}</td>
                      <td className="td">{fmtNumber(r.totalYieldKg)}</td>
                      <td className="td">{fmtMoney(r.revenue)}</td>
                    </tr>
                  ))}
                  {!cropProd.length && (
                    <tr><td colSpan={5}><EmptyState title="No production data" /></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card overflow-hidden">
            <h2 className="border-b border-slate-200/70 p-4 text-sm font-bold uppercase tracking-wide text-slate-500">Field performance detail</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="th">Field</th>
                    <th className="th">Area (ha)</th>
                    <th className="th">Crops</th>
                    <th className="th">Yield (kg)</th>
                    <th className="th">Expenses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {fieldPerf.map((r) => (
                    <tr key={r.fieldId}>
                      <td className="td font-semibold">{r.field}</td>
                      <td className="td">{fmtNumber(r.areaHectares, 2)}</td>
                      <td className="td">{r.crops}</td>
                      <td className="td">{fmtNumber(r.totalYieldKg)}</td>
                      <td className="td">{fmtMoney(r.expenses)}</td>
                    </tr>
                  ))}
                  {!fieldPerf.length && (
                    <tr><td colSpan={5}><EmptyState title="No field data" /></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
