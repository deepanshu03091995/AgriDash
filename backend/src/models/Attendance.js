import mongoose from 'mongoose';

export const ATTENDANCE_STATUSES = ['Present', 'Half-day', 'Absent', 'Leave'];

const attendanceSchema = new mongoose.Schema(
  {
    worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: [true, 'Worker is required'] },
    date: { type: Date, required: [true, 'Date is required'] },
    status: { type: String, enum: ATTENDANCE_STATUSES, default: 'Present' },
    hours: { type: Number, min: 0, max: 24, default: 8 },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

// One attendance record per worker per day (upserted by the controller)
attendanceSchema.index({ worker: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });

export default mongoose.model('Attendance', attendanceSchema);
