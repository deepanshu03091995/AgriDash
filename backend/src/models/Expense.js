import mongoose from 'mongoose';

export const EXPENSE_CATEGORIES = ['Seeds', 'Fertilizer', 'Pesticide', 'Irrigation', 'Labor', 'Equipment', 'Fuel', 'Transport', 'Other'];

const expenseSchema = new mongoose.Schema(
  {
    category: { type: String, enum: EXPENSE_CATEGORIES, required: [true, 'Category is required'] },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0, 'Amount cannot be negative'] },
    date: { type: Date, required: [true, 'Date is required'], default: Date.now },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 500 },
    field: { type: mongoose.Schema.Types.ObjectId, ref: 'Field', default: null },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', default: null },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

expenseSchema.index({ date: 1 });
expenseSchema.index({ category: 1 });
expenseSchema.index({ description: 'text' });

export default mongoose.model('Expense', expenseSchema);
