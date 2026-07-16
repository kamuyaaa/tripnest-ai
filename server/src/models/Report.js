import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: { type: String, default: 'general' },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export default mongoose.model('Report', reportSchema);
