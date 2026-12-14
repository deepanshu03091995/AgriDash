import mongoose from 'mongoose';

export const TASK_TYPES = ['Planting', 'Irrigation', 'Fertilization', 'Pest Control', 'Harvesting', 'Maintenance', 'Other'];
export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed', 'Cancelled'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    type: { type: String, enum: TASK_TYPES, required: [true, 'Task type is required'], default: 'Other' },
    field: { type: mongoose.Schema.Types.ObjectId, ref: 'Field', default: null },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', default: null },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', default: null },
    dueDate: { type: Date, required: [true, 'Due date is required'] },
    status: { type: String, enum: TASK_STATUSES, default: 'Pending' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    completedAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

taskSchema.index({ title: 'text', description: 'text' });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ status: 1, type: 1 });

export default mongoose.model('Task', taskSchema);
