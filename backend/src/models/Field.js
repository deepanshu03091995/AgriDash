import mongoose from 'mongoose';

export const SOIL_TYPES = ['Loamy', 'Clay', 'Sandy', 'Silty', 'Peaty', 'Chalky', 'Alluvial', 'Other'];
export const IRRIGATION_TYPES = ['Drip', 'Sprinkler', 'Flood', 'Center Pivot', 'Rain-fed', 'None', 'Other'];
export const FIELD_STATUSES = ['Active', 'Fallow', 'Preparing', 'Retired'];

const fieldSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Field name is required'], trim: true, maxlength: 120 },
    location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: 200 },
    areaHectares: { type: Number, required: [true, 'Area is required'], min: [0.01, 'Area must be greater than 0'] },
    soilType: { type: String, enum: SOIL_TYPES, default: 'Loamy' },
    irrigationType: { type: String, enum: IRRIGATION_TYPES, default: 'Rain-fed' },
    status: { type: String, enum: FIELD_STATUSES, default: 'Active' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

fieldSchema.index({ name: 'text', location: 'text' });

export default mongoose.model('Field', fieldSchema);
