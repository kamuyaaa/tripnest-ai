import mongoose from 'mongoose';

const invitationSchema = new mongoose.Schema({
  trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
  inviter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  invitee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  email: { type: String, required: true, lowercase: true, trim: true },
  role: { type: String, enum: ['editor', 'viewer'], default: 'viewer' },
  status: { type: String, enum: ['invited', 'accepted', 'declined', 'revoked'], default: 'invited' },
  sentAt: { type: Date, default: Date.now },
  acceptedAt: { type: Date, default: null },
}, { timestamps: true });

invitationSchema.index({ trip: 1, email: 1 }, { unique: true });

export default mongoose.model('Invitation', invitationSchema);
