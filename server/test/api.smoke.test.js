import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Trip from '../src/models/Trip.js';
import generateToken from '../src/utils/generateToken.js';

process.env.JWT_SECRET = 'tripnest-test-secret';

vi.mock('../src/services/emailService.js', () => ({
  sendEmail: vi.fn(async () => ({ sent: true })),
}));

let memoryDatabase;

beforeAll(async () => {
  memoryDatabase = await MongoMemoryServer.create();
  await mongoose.connect(memoryDatabase.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await memoryDatabase.stop();
});

async function createActiveUser(overrides = {}) {
  return User.create({ fullName: 'Test Traveller', email: `user-${Date.now()}-${Math.random()}@example.com`, passwordHash: await User.hashPassword('SecurePass123'), emailVerified: true, ...overrides });
}

describe('TripNest AI API smoke tests', () => {
  it('returns a healthy API response', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'tripnest-ai-api' });
  });

  it('protects trip data when no token is supplied', async () => {
    const response = await request(app).get('/api/trips');
    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Authentication token is required');
  });

  it('protects notifications when no token is supplied', async () => {
    const response = await request(app).get('/api/notifications');
    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Authentication token is required');
  });

  it('rejects an incomplete registration request before database work', async () => {
    const response = await request(app).post('/api/auth/register').send({ fullName: 'Test User' });
    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/required/i);
  });

  it('returns 404 for an unknown API path', async () => {
    const response = await request(app).get('/api/not-a-real-route');
    expect(response.status).toBe(404);
  });

  it('accepts valid registration data and starts email verification', async () => {
    const response = await request(app).post('/api/auth/register').send({
      fullName: 'Valid User', email: 'valid@example.com', password: 'SecurePass123', country: 'Kenya',
    });

    expect(response.status).toBe(202);
    expect(response.body.email).toBe('valid@example.com');
  });

  it('rejects duplicate user registration', async () => {
    await User.create({ fullName: 'Existing User', email: 'existing@example.com', passwordHash: await User.hashPassword('SecurePass123') });
    const response = await request(app).post('/api/auth/register').send({ fullName: 'Duplicate User', email: 'existing@example.com', password: 'SecurePass123' });

    expect(response.status).toBe(409);
  });

  it('logs in a valid active user and rejects an invalid password', async () => {
    await User.create({ fullName: 'Login User', email: 'login@example.com', passwordHash: await User.hashPassword('SecurePass123'), emailVerified: true });
    const valid = await request(app).post('/api/auth/login').send({ email: 'login@example.com', password: 'SecurePass123' });
    const invalid = await request(app).post('/api/auth/login').send({ email: 'login@example.com', password: 'wrong-password' });

    expect(valid.status).toBe(200);
    expect(valid.body.token).toBeTruthy();
    expect(invalid.status).toBe(401);
  });

  it('rejects an invalid trip when a verified destination is missing', async () => {
    const user = await createActiveUser();
    const response = await request(app).post('/api/trips').set('Authorization', `Bearer ${generateToken(user._id)}`).send({ tripName: 'Invalid Trip' });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/required/i);
  });

  it('creates a valid trip for an authenticated traveller', async () => {
    const user = await createActiveUser();
    const start = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const end = new Date(Date.now() + 172800000).toISOString().slice(0, 10);
    const response = await request(app).post('/api/trips').set('Authorization', `Bearer ${generateToken(user._id)}`).send({
      tripName: 'Nairobi Weekend', destination: 'Nairobi', country: 'Kenya', startDate: start, endDate: end, budget: 25000, currency: 'KES', groupSize: 1,
      location: { name: 'Nairobi', country: 'Kenya', placeId: 'test-nairobi' }, preferences: { interests: ['Food'] },
    });

    expect(response.status).toBe(201);
    expect(response.body.trip.tripName).toBe('Nairobi Weekend');
  });

  it('rejects an invalid expense amount for a joined trip member', async () => {
    const user = await createActiveUser();
    const trip = await Trip.create({ tripName: 'Expense Test', destination: 'Mombasa', country: 'Kenya', startDate: new Date(), endDate: new Date(Date.now() + 86400000), budget: 1000, currency: 'KES', groupSize: 1, creator: user._id, location: { name: 'Mombasa', placeId: 'test-mombasa' }, members: [{ user: user._id, email: user.email, role: 'owner', status: 'joined' }] });
    const response = await request(app).post(`/api/trips/${trip._id}/expenses`).set('Authorization', `Bearer ${generateToken(user._id)}`).send({ description: 'Taxi', amount: 0, currency: 'KES' });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/greater than zero/i);
  });

  it('blocks a normal user from administrator statistics', async () => {
    const user = await createActiveUser();
    const response = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${generateToken(user._id)}`);

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Admin access is required');
  });
});
