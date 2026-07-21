import mongoose from 'mongoose';

const pendingRegistrationSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  passwordHash: { type: String, required: true },
  country: { type: String, default: '' },
  theme: { type: String, default: 'light' },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { timestamps: true });

export default mongoose.model('PendingRegistration', pendingRegistrationSchema);
