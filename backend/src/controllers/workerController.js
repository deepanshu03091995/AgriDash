import Worker from '../models/Worker.js';
import Attendance from '../models/Attendance.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

/** Upsert one attendance record per worker per day. */
export const markAttendance = catchAsync(async (req, res) => {
  const { date, status = 'Present', hours = 8, notes } = req.body;
  const worker = await Worker.findById(req.params.id);
  if (!worker) throw new ApiError(404, 'Worker not found');

  const day = new Date(date);
  day.setHours(0, 0, 0, 0);

  const doc = await Attendance.findOneAndUpdate(
    { worker: worker._id, date: day },
    { worker: worker._id, date: day, status, hours, notes },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).populate('worker', 'name position wagePerDay');

  res.status(201).json({ success: true, data: doc });
});

/** List attendance across all workers, optional ?worker=&from=&to=&limit= */
export const listAttendance = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.worker) filter.worker = req.query.worker;
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = new Date(req.query.from);
    if (req.query.to) {
      const to = new Date(req.query.to);
      to.setHours(23, 59, 59, 999);
      filter.date.$lte = to;
    }
  }
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 50));
  const items = await Attendance.find(filter)
    .populate('worker', 'name position wagePerDay')
    .sort('-date')
    .limit(limit)
    .lean();
  res.json({ success: true, count: items.length, data: items });
});

/** Attendance history for a single worker. */
export const workerAttendance = catchAsync(async (req, res) => {
  const items = await Attendance.find({ worker: req.params.id })
    .sort('-date')
    .limit(100)
    .lean();
  res.json({ success: true, count: items.length, data: items });
});
