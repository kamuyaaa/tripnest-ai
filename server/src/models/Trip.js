import crypto from 'crypto';
import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema(
  {
    tripName: {
      type: String,
      required: true,
      trim: true,
    },
    destination: {
      type: String,
      required: true,
      trim: true,
    },
    country: {
      type: String,
      default: '',
      trim: true,
    },
    location: {
      name: { type: String, default: '' },
      placeId: { type: String, default: '' },
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    coverImage: {
      url: { type: String, default: '' },
      alt: { type: String, default: '' },
      source: { type: String, default: '' },
      sourceId: { type: String, default: '' },
      photographer: { type: String, default: '' },
      metadata: {
        width: { type: Number, default: null },
        height: { type: Number, default: null },
        color: { type: String, default: '' },
      },
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    budget: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'KES',
      uppercase: true,
      trim: true,
    },
    groupSize: {
      type: Number,
      required: true,
      min: 1,
    },
    aiEnabled: {
      type: Boolean,
      default: true,
    },
    preferences: {
      travelerType: { type: String, default: '' },
      travelStyle: { type: String, default: '' },
      interests: [{ type: String, trim: true }],
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        email: { type: String, default: '', lowercase: true, trim: true },
        role: { type: String, enum: ['owner', 'editor', 'viewer'], default: 'viewer' },
        status: { type: String, enum: ['invited', 'joined'], default: 'invited' },
        joinedAt: { type: Date, default: null },
      },
    ],
    inviteCode: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(4).toString('hex'),
    },
    status: {
      type: String,
      enum: ['planning', 'active', 'completed', 'cancelled'],
      default: 'planning',
    },
    itinerary: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    itineraryGeneratedAt: {
      type: Date,
      default: null,
    },
    itineraryGenerationStatus: {
      type: String,
      enum: ['idle', 'generating', 'completed', 'failed'],
      default: 'idle',
    },
    itineraryGenerationError: { type: String, default: '' },
    itineraryApprovedAt: { type: Date, default: null },
    itineraryApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    itineraryVotes: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      vote: { type: String, enum: ['approve', 'request_changes'] },
      createdAt: { type: Date, default: Date.now },
    }],
  },
  { timestamps: true }
);

export default mongoose.model('Trip', tripSchema);
