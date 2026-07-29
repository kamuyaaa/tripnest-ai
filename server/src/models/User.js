import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: function passwordRequired() {
        return this.authProvider === 'email';
      },
    },
    authProvider: {
      type: String,
      enum: ['email', 'google'],
      default: 'email',
    },
    googleId: {
      type: String,
      default: '',
      index: true,
    },
    profilePicture: {
      type: String,
      default: '',
    },
    phoneNumber: {
      type: String,
      default: '',
    },
    country: {
      type: String,
      default: '',
    },
    dateOfBirth: {
      type: String,
      default: '',
    },
    nationality: {
      type: String,
      default: '',
    },
    gender: {
      type: String,
      default: '',
    },
    homeTown: {
      type: String,
      default: '',
    },
    language: {
      type: String,
      default: 'English',
    },
    bio: {
      type: String,
      default: '',
    },
    travelPreferences: {
      styles: [{ type: String, trim: true }],
      interests: [{ type: String, trim: true }],
      preferredAirlines: [{ type: String, trim: true }],
      preferredHotels: [{ type: String, trim: true }],
    },
    passport: {
      number: { type: String, default: '' },
      issueDate: { type: String, default: '' },
      expiryDate: { type: String, default: '' },
    },
    documents: [{ name: { type: String, trim: true }, url: { type: String, trim: true } }],
    savedPlaces: [{
      name: { type: String, trim: true },
      country: { type: String, trim: true },
      reason: { type: String, trim: true, default: '' },
      image: { type: String, trim: true, default: '' },
      savedAt: { type: Date, default: Date.now },
    }],
    onboardingCompleted: { type: Boolean, default: false },
    preferences: {
      theme: { type: String, default: 'light' },
      language: { type: String, default: 'English' },
      currency: { type: String, default: 'KES' },
      timeZone: { type: String, default: 'Africa/Nairobi' },
      notifications: {
        tripReminders: { type: Boolean, default: true },
        bookingConfirmations: { type: Boolean, default: true },
        priceAlerts: { type: Boolean, default: true },
        marketingOffers: { type: Boolean, default: false },
        emailUpdates: { type: Boolean, default: true },
      },
      privacy: {
        profileVisibility: { type: String, enum: ['private', 'trip_members'], default: 'trip_members' },
        shareTripActivity: { type: Boolean, default: true },
      },
    },
    accountStatus: {
      type: String,
      enum: ['active', 'disabled'],
      default: 'active',
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      index: true,
    },
    username: {
      type: String,
      default: '',
      trim: true,
      sparse: true,
      index: true,
    },
    adminPasswordResetRequired: {
      type: Boolean,
      default: false,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    verificationTokenHash: {
      type: String,
      default: '',
    },
    passwordResetTokenHash: {
      type: String,
      default: '',
    },
    passwordResetExpires: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.statics.hashPassword = function hashPassword(password) {
  return bcrypt.hash(password, 12);
};

export default mongoose.model('User', userSchema);
