import mongoose from 'mongoose';

const debtSettlementSchema = new mongoose.Schema({
  trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
  fromUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  toUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true, min: 0.01 },
  method: { type: String, enum: ['mpesa', 'cash', 'bank', 'other'], default: 'other' },
  status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending', index: true },
  acceptedAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.model('DebtSettlement', debtSettlementSchema);
