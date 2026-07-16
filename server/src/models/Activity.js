import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', default: null },
    type: {
      type: String,
    enum: ['trip_created', 'trip_joined', 'expense_added', 'debt_settled', 'user_updated', 'admin_created', 'email_sent', 'ai_itinerary_generated'],
      required: true,
    },
    message: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export default mongoose.model('Activity', activitySchema);
