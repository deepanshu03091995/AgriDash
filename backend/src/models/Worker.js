import mongoose from 'mongoose';

export const WORKER_STATUSES = ['Active', 'On Leave', 'Inactive'];

const workerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Worker name is required'], trim: true, maxlength: 120 },
    position: { type: String, trim: true, maxlength: 120, default: 'Farm Worker' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    // Optional link to a login account (lets a worker update their own tasks).
    // No default on purpose: sparse unique index only applies when the field exists.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    wagePerDay: { type: Number, required: [true, 'Daily wage is required'], min: [0, 'Wage cannot be negative'] },
    hireDate: { type: Date, default: Date.now },
    status: { type: String, enum: WORKER_STATUSES, default: 'Active' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true },
);

workerSchema.index({ name: 'text', position: 'text' });

export default mongoose.model('Worker', workerSchema);
