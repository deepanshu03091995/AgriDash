import Task from '../models/Task.js';
import Worker from '../models/Worker.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

const populate = [
  { path: 'field', select: 'name location' },
  { path: 'crop', select: 'name variety' },
  { path: 'assignedTo', select: 'name position' },
];

/**
 * PATCH /api/tasks/:id/status
 * Admins/managers can set any status. Workers may only move tasks assigned
 * to their linked worker profile to 'In Progress' or 'Completed'.
 */
export const updateStatus = catchAsync(async (req, res) => {
  const { status } = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  if (req.user.role === 'worker') {
    const profile = await Worker.findOne({ user: req.user._id });
    if (!profile || !task.assignedTo || String(task.assignedTo) !== String(profile._id)) {
      throw new ApiError(403, 'You can only update tasks that are assigned to you.');
    }
    if (!['In Progress', 'Completed'].includes(status)) {
      throw new ApiError(400, 'Workers can only set a task to In Progress or Completed.');
    }
  }

  task.status = status;
  task.completedAt = status === 'Completed' ? new Date() : null;
  await task.save();

  res.json({ success: true, data: await task.populate(populate) });
});
