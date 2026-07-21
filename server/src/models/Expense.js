import mongoose from 'mongoose';

const splitSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    percentage: { type: Number, default: 0, min: 0, max: 100 },
    settled: { type: Boolean, default: false },
    settledAt: { type: Date, default: null },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, default: 'other', trim: true, lowercase: true },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, default: 'KES', trim: true },
    originalAmount: { type: Number, default: null },
    originalCurrency: { type: String, default: '', trim: true },
    exchangeRate: { type: Number, default: 1 },
    splitType: { type: String, enum: ['equal', 'percentage', 'custom'], default: 'equal' },
    splits: [splitSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Expense', expenseSchema);
