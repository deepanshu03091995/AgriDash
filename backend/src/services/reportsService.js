import Crop from '../models/Crop.js';
import Field from '../models/Field.js';
import Expense from '../models/Expense.js';
import Attendance from '../models/Attendance.js';

const monthLabel = (y, m) => new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

const parseRange = ({ from, to } = {}) => {
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) {
    const t = new Date(to);
    t.setHours(23, 59, 59, 999);
    range.$lte = t;
  }
  return range;
};

const hasRange = (r) => r.$gte || r.$lte;

/** Crop-wise production: total harvested yield and revenue per crop name. */
export const cropProductionReport = async () => {
  const rows = await Crop.aggregate([
    { $group: {
        _id: '$name',
        crops: { $sum: 1 },
        harvested: { $sum: { $cond: [{ $ifNull: ['$actualYieldKg', false] }, 1, 0] } },
        totalYieldKg: { $sum: { $ifNull: ['$actualYieldKg', 0] } },
        expectedYieldKg: { $sum: { $ifNull: ['$expectedYieldKg', 0] } },
        revenue: { $sum: { $multiply: [{ $ifNull: ['$actualYieldKg', 0] }, { $ifNull: ['$salePricePerKg', 0] }] } },
      } },
    { $sort: { totalYieldKg: -1 } },
  ]);
  return rows.map((r) => ({ crop: r._id, crops: r.crops, harvested: r.harvested, totalYieldKg: r.totalYieldKg, expectedYieldKg: r.expectedYieldKg, revenue: r.revenue }));
};

/** Field-wise performance: area, crop count, yield and expenses per field. */
export const fieldPerformanceReport = async () => {
  const fields = await Field.find().select('name location areaHectares status').lean();
  const [cropAgg, expenseAgg] = await Promise.all([
    Crop.aggregate([
      { $group: { _id: '$field', crops: { $sum: 1 }, totalYieldKg: { $sum: { $ifNull: ['$actualYieldKg', 0] } } } },
    ]),
    Expense.aggregate([
      { $match: { field: { $ne: null } } },
      { $group: { _id: '$field', expenses: { $sum: '$amount' } } },
    ]),
  ]);
  const cropByField = new Map(cropAgg.map((c) => [String(c._id), c]));
  const expByField = new Map(expenseAgg.map((e) => [String(e._id), e.expenses]));
  return fields
    .map((f) => ({
      fieldId: f._id,
      field: f.name,
      location: f.location,
      areaHectares: f.areaHectares,
      status: f.status,
      crops: cropByField.get(String(f._id))?.crops || 0,
      totalYieldKg: cropByField.get(String(f._id))?.totalYieldKg || 0,
      expenses: expByField.get(String(f._id)) || 0,
    }))
    .sort((a, b) => b.totalYieldKg - a.totalYieldKg);
};

/** Labor costs from attendance records: Present = full day, Half-day = 0.5. */
export const laborCostReport = async ({ from, to } = {}) => {
  const range = parseRange({ from, to });
  const filter = hasRange(range) ? { date: range } : {};
  const rows = await Attendance.find(filter).populate('worker', 'name wagePerDay position').lean();

  const byMonth = new Map();
  let total = 0;
  for (const r of rows) {
    const wage = r.worker?.wagePerDay || 0;
    const factor = r.status === 'Present' ? 1 : r.status === 'Half-day' ? 0.5 : 0;
    const cost = wage * factor;
    total += cost;
    // Key by zero-padded year-month so chronological sorting works (labels sort alphabetically!)
    const key = `${r.date.getFullYear()}-${String(r.date.getMonth() + 1).padStart(2, '0')}`;
    const entry = byMonth.get(key) || { key, month: monthLabel(r.date.getFullYear(), r.date.getMonth() + 1), cost: 0, days: 0, records: 0 };
    entry.cost += cost;
    entry.days += factor;
    entry.records += 1;
    byMonth.set(key, entry);
  }
  const monthly = [...byMonth.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(({ key, ...rest }) => rest);
  return { total, monthly, records: rows.length };
};

/** Profit / loss: crop revenue (yield × sale price) minus expenses, per month. */
export const profitLossReport = async ({ from, to } = {}) => {
  const range = parseRange({ from, to });

  const cropFilter = { actualHarvestDate: { $ne: null } };
  if (hasRange(range)) cropFilter.actualHarvestDate = range;
  const crops = await Crop.find(cropFilter).select('actualHarvestDate actualYieldKg salePricePerKg').lean();

  const expFilter = hasRange(range) ? { date: range } : {};
  const expenseRows = await Expense.find(expFilter).select('date amount').lean();

  const byMonth = new Map();
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const add = (date, patch) => {
    const key = keyOf(date);
    const entry = byMonth.get(key) || { key, month: monthLabel(date.getFullYear(), date.getMonth() + 1), revenue: 0, expense: 0, profit: 0 };
    Object.assign(entry, patch);
    byMonth.set(key, entry);
  };

  for (const c of crops) {
    if (!c.actualHarvestDate) continue;
    const key = keyOf(c.actualHarvestDate);
    add(c.actualHarvestDate, { revenue: (byMonth.get(key)?.revenue || 0) + (c.actualYieldKg || 0) * (c.salePricePerKg || 0) });
  }
  for (const e of expenseRows) {
    const key = keyOf(e.date);
    add(e.date, { expense: (byMonth.get(key)?.expense || 0) + e.amount });
  }

  const monthly = [...byMonth.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(({ key, ...m }) => ({ ...m, profit: m.revenue - m.expense }));

  const totals = monthly.reduce(
    (acc, m) => ({ revenue: acc.revenue + m.revenue, expense: acc.expense + m.expense, profit: acc.profit + m.profit }),
    { revenue: 0, expense: 0, profit: 0 },
  );
  return { totals, monthly };
};
