import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Trip from '../src/models/Trip.js';
import Expense from '../src/models/Expense.js';
import generateToken from '../src/utils/generateToken.js';
import { connectTestDatabase, disconnectTestDatabase } from './helpers/database.js';

process.env.JWT_SECRET = 'tripnest-test-secret';

let database;
let owner;
let member;
let outsider;
let trip;
let ownerToken;
let memberToken;
let outsiderToken;

beforeAll(async () => {
  database = await connectTestDatabase();
  const passwordHash = await User.hashPassword('SecurePass123');
  [owner, member, outsider] = await Promise.all([
    User.create({ fullName: 'Trip Owner', email: 'owner@example.com', passwordHash, emailVerified: true }),
    User.create({ fullName: 'Trip Member', email: 'member@example.com', passwordHash, emailVerified: true }),
    User.create({ fullName: 'Outsider', email: 'outsider@example.com', passwordHash, emailVerified: true }),
  ]);
  trip = await Trip.create({
    tripName: 'Mombasa Escape', destination: 'Mombasa', country: 'Kenya', startDate: new Date(Date.now() + 86400000), endDate: new Date(Date.now() + 172800000), budget: 20000, currency: 'KES', groupSize: 2, creator: owner._id,
    location: { name: 'Mombasa', placeId: 'mombasa-test' },
    members: [
      { user: owner._id, email: owner.email, role: 'owner', status: 'joined' },
      { user: member._id, email: member.email, role: 'editor', status: 'joined' },
    ],
  });
  ownerToken = generateToken(owner._id);
  memberToken = generateToken(member._id);
  outsiderToken = generateToken(outsider._id);
});

afterAll(() => disconnectTestDatabase(database));

describe('Trips and expenses API', () => {
  it('lists a trip for a member but hides it from an unrelated user', async () => {
    const memberTrips = await request(app).get('/api/trips').set('Authorization', `Bearer ${memberToken}`);
    const outsiderTrips = await request(app).get('/api/trips').set('Authorization', `Bearer ${outsiderToken}`);
    expect(memberTrips.status).toBe(200);
    expect(memberTrips.body.trips).toHaveLength(1);
    expect(outsiderTrips.body.trips).toHaveLength(0);
  });

  it('returns 404 when a user tries to read a trip they do not belong to', async () => {
    const response = await request(app).get(`/api/trips/${trip._id}`).set('Authorization', `Bearer ${outsiderToken}`);
    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Trip not found');
  });

  it('saves a travel suggestion only once and allows it to be removed', async () => {
    const save = await request(app).post('/api/trips/suggestions/save').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'Diani', country: 'Kenya', reason: 'Beach holiday' });
    const duplicate = await request(app).post('/api/trips/suggestions/save').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'Diani', country: 'Kenya' });
    const remove = await request(app).delete('/api/trips/suggestions/saved/diani-kenya').set('Authorization', `Bearer ${ownerToken}`);
    expect(save.status).toBe(201);
    expect(duplicate.body.savedPlaces).toHaveLength(1);
    expect(remove.body.savedPlaces).toHaveLength(0);
  });

  it('creates an equal expense split between the joined trip members', async () => {
    const response = await request(app).post(`/api/trips/${trip._id}/expenses`).set('Authorization', `Bearer ${ownerToken}`).send({ description: 'Hotel', amount: 1000, currency: 'KES', splitType: 'equal' });
    expect(response.status).toBe(201);
    expect(response.body.expense.splits).toHaveLength(2);
    expect(response.body.expense.splits.map((split) => split.amount)).toEqual([500, 500]);
  });

  it('lets the payer update an expense but blocks an unrelated user', async () => {
    const expense = await Expense.findOne({ trip: trip._id });
    const update = await request(app).patch(`/api/trips/${trip._id}/expenses/${expense._id}`).set('Authorization', `Bearer ${ownerToken}`).send({ description: 'Hotel and breakfast' });
    const forbidden = await request(app).patch(`/api/trips/${trip._id}/expenses/${expense._id}`).set('Authorization', `Bearer ${outsiderToken}`).send({ description: 'Changed' });
    expect(update.status).toBe(200);
    expect(update.body.expense.description).toBe('Hotel and breakfast');
    expect(forbidden.status).toBe(404);
  });

  it('lists balances for a member and permits the trip owner to delete the expense', async () => {
    const expense = await Expense.findOne({ trip: trip._id });
    const list = await request(app).get(`/api/trips/${trip._id}/expenses`).set('Authorization', `Bearer ${memberToken}`);
    const deletion = await request(app).delete(`/api/trips/${trip._id}/expenses/${expense._id}`).set('Authorization', `Bearer ${ownerToken}`);
    expect(list.status).toBe(200);
    expect(list.body.expenses).toHaveLength(1);
    expect(list.body.debts).toHaveLength(1);
    expect(deletion.status).toBe(200);
    expect(await Expense.countDocuments({ trip: trip._id })).toBe(0);
  });
});
