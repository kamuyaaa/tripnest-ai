import Activity from '../models/Activity.js';

export async function logActivity({ actor = null, trip = null, type, message, metadata = {} }) {
  try {
    await Activity.create({ actor, trip, type, message, metadata });
  } catch (error) {
    console.error('Activity logging failed:', error.message);
  }
}
