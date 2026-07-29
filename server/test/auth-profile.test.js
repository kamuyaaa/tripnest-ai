import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import generateToken from '../src/utils/generateToken.js';
import { connectTestDatabase, disconnectTestDatabase } from './helpers/database.js';

process.env.JWT_SECRET = 'tripnest-test-secret';
vi.mock('../src/services/emailService.js', () => ({ sendEmail: vi.fn(async () => ({ sent: true })) }));

let database;
let user;
let token;

beforeAll(async () => {
  database = await connectTestDatabase();
  user = await User.create({
    fullName: 'Profile Tester', email: 'profile@example.com', country: 'Kenya', emailVerified: true,
    passwordHash: await User.hashPassword('SecurePass123'), preferences: { currency: 'KES' },
  });
  token = generateToken(user._id);
});

afterAll(() => disconnectTestDatabase(database));

describe('Authentication and profile API', () => {
  it('returns the authenticated user profile', async () => {
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ email: 'profile@example.com', fullName: 'Profile Tester' });
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('updates permitted profile fields and normalizes the selected currency', async () => {
    const response = await request(app).patch('/api/auth/me').set('Authorization', `Bearer ${token}`).send({
      fullName: 'Updated Profile', bio: 'I enjoy city breaks.', preferences: { currency: 'usd', theme: 'dark' },
    });
    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ fullName: 'Updated Profile', bio: 'I enjoy city breaks.' });
    expect(response.body.user.preferences.currency).toBe('USD');
  });

  it('rejects a password change when the current password is wrong', async () => {
    const response = await request(app).patch('/api/auth/password').set('Authorization', `Bearer ${token}`).send({ currentPassword: 'incorrect', newPassword: 'NewSecurePass123' });
    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/current password is incorrect/i);
  });

  it('changes a password and permits login with the new password', async () => {
    const change = await request(app).patch('/api/auth/password').set('Authorization', `Bearer ${token}`).send({ currentPassword: 'SecurePass123', newPassword: 'NewSecurePass123' });
    const login = await request(app).post('/api/auth/login').send({ email: 'profile@example.com', password: 'NewSecurePass123' });
    expect(change.status).toBe(200);
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();
  });

  it('requires an email address before starting password recovery', async () => {
    const response = await request(app).post('/api/auth/forgot-password').send({});
    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/email is required/i);
  });
});
