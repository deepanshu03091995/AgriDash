import Expense from '../models/Expense.js';
import catchAsync from '../utils/catchAsync.js';

/** Totals grouped by category, optional ?from=&to= (ISO dates). */
export const summary = catchAsync(async (req, res) => {
  const match = {};
  if (req.query.from || req.query.to) {
    match.date = {};
    if (req.query.from) match.date.$gte = new Date(req.query.from);
    if (req.query.to) {
      const to = new Date(req.query.to);
      to.setHours(23, 59, 59, 999);
      match.date.$lte = to;
    }
  }

  const [byCategory, totalAgg] = await Promise.all([
    Expense.aggregate([
      { $match: match },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
  ]);

  res.json({
    success: true,
    data: {
      total: totalAgg[0]?.total || 0,
      count: totalAgg[0]?.count || 0,
      byCategory: byCategory.map((b) => ({ category: b._id, total: b.total, count: b.count })),
    },
  });
});
