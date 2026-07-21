import Notification from '../models/Notification.js';

export async function notifyUsers({ recipients, actor = null, trip = null, type, title, message, metadata = {} }) {
  const ids = [...new Set((recipients || []).filter(Boolean).map((id) => String(id)))];
  if (!ids.length) return;
  try {
    await Notification.insertMany(ids.map((recipient) => ({ recipient, actor, trip, type, title, message, metadata })));
  } catch (error) {
    console.error('Notification creation failed:', error.message);
  }
}

export function joinedMemberIds(trip) {
  return trip.members.filter((member) => member.status === 'joined' && member.user).map((member) => member.user);
}
