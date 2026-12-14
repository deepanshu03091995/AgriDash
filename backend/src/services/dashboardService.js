import Field from '../models/Field.js';
import Crop from '../models/Crop.js';
import Worker from '../models/Worker.js';
import Equipment from '../models/Equipment.js';
import Expense from '../models/Expense.js';
import Task from '../models/Task.js';

const MONTHS_BACK = 6;

const monthLabel = (y, m) =>
  new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

export const getOverview = async () => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - (MONTHS_BACK - 1), 1);
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [
    totalFields,
    activeFields,
    activeCrops,
    totalWorkers,
    activeWorkers,
    availableEquipment,
    monthlyExpenseAgg,
    upcomingTasks,
    upcomingHarvests,
    expensesByCategory,
    cropsByStage,
    monthlyExpensesAgg,
    recentExpenses,
  ] = await Promise.all([
    Field.countDocuments(),
    Field.countDocuments({ status: 'Active' }),
    Crop.countDocuments({ status: { $in: ['Planned', 'Growing', 'Ready'] } }),
    Worker.countDocuments(),
    Worker.countDocuments({ status: 'Active' }),
    Equipment.countDocuments({ status: 'Available' }),
    Expense.aggregate([{ $match: { date: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Task.find({ status: { $nin: ['Completed', 'Cancelled'] } })
      .sort('dueDate')
      .limit(8)
      .populate('field', 'name location')
      .populate('assignedTo', 'name position')
      .lean(),
    Crop.find({
      expectedHarvestDate: { $gte: now, $lte: in30Days },
      status: { $in: ['Planned', 'Growing', 'Ready'] },
    })
      .sort('expectedHarvestDate')
      .limit(8)
      .populate('field', 'name location')
      .lean(),
    Expense.aggregate([
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Crop.aggregate([{ $group: { _id: '$growthStage', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Expense.aggregate([
      { $match: { date: { $gte: sixMonthsAgo } } },
      { $group: { _id: { y: { $year: '$date' }, m: { $month: '$date' } }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
    Expense.find()
      .sort('-date')
      .limit(6)
      .populate('field', 'name')
      .populate('crop', 'name')
      .populate('recordedBy', 'name')
      .lean(),
  ]);

  // Fill in missing months so the chart always has a continuous axis
  const monthlyExpenses = [];
  for (let i = MONTHS_BACK - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const found = monthlyExpensesAgg.find((r) => r._id.y === d.getFullYear() && r._id.m === d.getMonth() + 1);
    monthlyExpenses.push({ month: monthLabel(d.getFullYear(), d.getMonth() + 1), total: found?.total || 0, count: found?.count || 0 });
  }

  return {
    totals: {
      fields: totalFields,
      activeFields,
      activeCrops,
      workers: totalWorkers,
      activeWorkers,
      equipmentAvailable: availableEquipment,
      monthlyExpenses: monthlyExpenseAgg[0]?.total || 0,
    },
    upcomingTasks,
    upcomingHarvests,
    expensesByCategory: expensesByCategory.map((e) => ({ category: e._id, total: e.total, count: e.count })),
    cropsByStage: cropsByStage.map((c) => ({ stage: c._id, count: c.count })),
    monthlyExpenses,
    recentExpenses,
  };
};
