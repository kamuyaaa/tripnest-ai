import User from '../models/User.js';

export async function seedInitialAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    return;
  }

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    return;
  }

  const passwordHash = await User.hashPassword(adminPassword);
  await User.create({
    fullName: process.env.ADMIN_NAME || 'TripNest Admin',
    email: adminEmail,
    username: process.env.ADMIN_USERNAME || 'admin',
    passwordHash,
    role: 'admin',
    emailVerified: true,
    adminPasswordResetRequired: true,
  });

  console.log('Seeded initial TripNest admin account');
}
