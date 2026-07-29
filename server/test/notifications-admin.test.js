import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Notification from '../src/models/Notification.js';
import Report from '../src/models/Report.js';
import Activity from '../src/models/Activity.js';
import generateToken from '../src/utils/generateToken.js';
import { connectTestDatabase, disconnectTestDatabase } from './helpers/database.js';

process.env.JWT_SECRET = 'tripnest-test-secret';

let database;
let user;
let otherUser;
let admin;
let userToken;
let adminToken;
let ownNotification;
let foreignNotification;

beforeAll(async () => {
  database = await connectTestDatabase();
  const passwordHash = await User.hashPassword('SecurePass123');
  [user, otherUser, admin] = await Promise.all([
    User.create({ fullName: 'Notification User', email: 'notify@example.com', passwordHash, emailVerified: true }),
    User.create({ fullName: 'Other User', email: 'other@example.com', passwordHash, emailVerified: true }),
    User.create({ fullName: 'System Admin', email: 'admin@example.com', username: 'systemadmin', passwordHash, emailVerified: true, role: 'admin' }),
  ]);
  [ownNotification, foreignNotification] = await Promise.all([
    Notification.create({ recipient: user._id, actor: admin._id, type: 'trip_created', title: 'Trip created', message: 'Your trip was created.' }),
    Notification.create({ recipient: otherUser._id, actor: admin._id, type: 'trip_created', title: 'Private notification', message: 'This belongs to another account.' }),
  ]);
  userToken = generateToken(user._id);
  adminToken = generateToken(admin._id);
});

afterAll(() => disconnectTestDatabase(database));

describe('Notifications and administration API', () => {
  it('lists only the signed-in user notifications and reports unread count', async () => {
    const response = await request(app).get('/api/notifications').set('Authorization', `Bearer ${userToken}`);
    expect(response.status).toBe(200);
    expect(response.body.notifications).toHaveLength(1);
    expect(response.body.unreadCount).toBe(1);
  });

  it('marks an owned notification as read but protects another user notification', async () => {
    const own = await request(app).patch(`/api/notifications/${ownNotification._id}/read`).set('Authorization', `Bearer ${userToken}`);
    const foreign = await request(app).patch(`/api/notifications/${foreignNotification._id}/read`).set('Authorization', `Bearer ${userToken}`);
    expect(own.status).toBe(200);
    expect(own.body.notification.readAt).toBeTruthy();
    expect(foreign.status).toBe(404);
  });

  it('marks all remaining notifications as read', async () => {
    await Notification.create({ recipient: user._id, type: 'expense_added', title: 'Expense', message: 'An expense was added.' });
    const response = await request(app).patch('/api/notifications/read-all').set('Authorization', `Bearer ${userToken}`);
    const unread = await Notification.countDocuments({ recipient: user._id, readAt: null });
    expect(response.status).toBe(200);
    expect(unread).toBe(0);
  });

  it('allows a normal user to submit a report that is visible to an administrator', async () => {
    const submit = await request(app).post('/api/reports').set('Authorization', `Bearer ${userToken}`).send({ title: 'Trip issue', type: 'technical', message: 'The itinerary needs review.' });
    const reports = await request(app).get('/api/admin/reports').set('Authorization', `Bearer ${adminToken}`);
    expect(submit.status).toBe(201);
    expect(await Report.countDocuments({ generatedBy: user._id })).toBe(1);
    expect(reports.body.reports[0]).toMatchObject({ title: 'Trip issue', type: 'technical', payload: { message: 'The itinerary needs review.' } });
  });

  it('allows an administrator to search users and read dashboard statistics', async () => {
    const users = await request(app).get('/api/admin/users?search=Notification').set('Authorization', `Bearer ${adminToken}`);
    const stats = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(users.status).toBe(200);
    expect(users.body.users).toHaveLength(1);
    expect(stats.status).toBe(200);
    expect(stats.body.stats.users).toBe(3);
  });

  it('allows an administrator to disable a user but prevents deleting their own account', async () => {
    const update = await request(app).patch(`/api/admin/users/${otherUser._id}`).set('Authorization', `Bearer ${adminToken}`).send({ accountStatus: 'disabled' });
    const selfDelete = await request(app).delete(`/api/admin/users/${admin._id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(update.status).toBe(200);
    expect(update.body.user.accountStatus).toBe('disabled');
    expect(selfDelete.status).toBe(400);
    expect(selfDelete.body.message).toMatch(/cannot delete your own/i);
  });

  it('returns activity logs in pages of ten newest records for an administrator', async () => {
    await Promise.all(Array.from({ length: 12 }, (_, index) => Activity.create({ actor: admin._id, type: 'test_activity', message: `Activity ${index}` })));
    const pageOne = await request(app).get('/api/admin/activity?page=1&limit=10').set('Authorization', `Bearer ${adminToken}`);
    const pageTwo = await request(app).get('/api/admin/activity?page=2&limit=10').set('Authorization', `Bearer ${adminToken}`);
    expect(pageOne.status).toBe(200);
    expect(pageOne.body.activity).toHaveLength(10);
    expect(pageOne.body.pagination).toMatchObject({ page: 1, limit: 10, pages: 2 });
    expect(pageTwo.body.activity.length).toBeGreaterThan(0);
  });
});
