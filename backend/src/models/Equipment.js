import mongoose from 'mongoose';

export const EQUIPMENT_TYPES = ['Tractor', 'Harvester', 'Plough', 'Sprayer', 'Seeder', 'Irrigation Pump', 'Trailer', 'Mower', 'Other'];
export const EQUIPMENT_STATUSES = ['Available', 'In Use', 'Under Maintenance', 'Retired'];

const equipmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Equipment name is required'], trim: true, maxlength: 120 },
    type: { type: String, enum: EQUIPMENT_TYPES, required: [true, 'Equipment type is required'] },
    serialNumber: { type: String, trim: true, maxlength: 100, default: '' },
    purchaseDate: { type: Date, default: null },
    status: { type: String, enum: EQUIPMENT_STATUSES, default: 'Available' },
    lastMaintenanceDate: { type: Date, default: null },
    nextMaintenanceDate: { type: Date, default: null },
    fuelUsedLiters: { type: Number, min: 0, default: 0 },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

equipmentSchema.index({ name: 'text', type: 'text', serialNumber: 'text' });

export default mongoose.model('Equipment', equipmentSchema);
