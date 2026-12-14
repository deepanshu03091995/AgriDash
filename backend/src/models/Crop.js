import mongoose from 'mongoose';

export const GROWTH_STAGES = ['Seed', 'Germination', 'Vegetative', 'Flowering', 'Fruiting', 'Ripening', 'Harvested', 'Failed'];
export const CROP_STATUSES = ['Planned', 'Growing', 'Ready', 'Harvested', 'Failed'];

const cropSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Crop name is required'], trim: true, maxlength: 120 },
    variety: { type: String, trim: true, maxlength: 120, default: '' },
    field: { type: mongoose.Schema.Types.ObjectId, ref: 'Field', required: [true, 'A field is required'] },
    plantingDate: { type: Date, required: [true, 'Planting date is required'] },
    expectedHarvestDate: { type: Date, required: [true, 'Expected harvest date is required'] },
    actualHarvestDate: { type: Date, default: null },
    growthStage: { type: String, enum: GROWTH_STAGES, default: 'Seed' },
    status: { type: String, enum: CROP_STATUSES, default: 'Planned' },
    areaPlantedHectares: { type: Number, min: 0, default: null },
    expectedYieldKg: { type: Number, min: 0, default: null },
    actualYieldKg: { type: Number, min: 0, default: null },
    salePricePerKg: { type: Number, min: 0, default: 0 },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

cropSchema.pre('validate', function (next) {
  if (this.plantingDate && this.expectedHarvestDate && this.expectedHarvestDate < this.plantingDate) {
    this.invalidate('expectedHarvestDate', 'Expected harvest date cannot be before the planting date');
  }
  next();
});

cropSchema.index({ name: 'text', variety: 'text' });
cropSchema.index({ field: 1, status: 1 });
cropSchema.index({ expectedHarvestDate: 1 });

export default mongoose.model('Crop', cropSchema);
