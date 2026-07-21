import Notification from '../models/Notification.js';

export async function listNotifications(req, res, next) {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(50).populate('actor', 'fullName profilePicture').populate('trip', 'tripName'),
      Notification.countDocuments({ recipient: req.user._id, readAt: null }),
    ]);
    res.json({ notifications, unreadCount });
  } catch (error) { next(error); }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { readAt: new Date() }, { new: true });
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    res.json({ notification });
  } catch (error) { next(error); }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ recipient: req.user._id, readAt: null }, { readAt: new Date() });
    res.json({ message: 'Notifications marked as read' });
  } catch (error) { next(error); }
}
