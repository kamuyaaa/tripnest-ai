import bcrypt from 'bcryptjs';
import AdminSeedCredential from '../models/AdminSeedCredential.js';
import User from '../models/User.js';

export async function seedInitialAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    return;
  }

  const existingSeed = await AdminSeedCredential.findOne({ email: adminEmail });
  if (existingSeed) {
    return;
  }

  const passwordHash = await User.hashPassword(adminPassword);
  await AdminSeedCredential.create({
    email: adminEmail,
    passwordHash,
  });

  console.log('Seeded admin authorization credential');
}

export async function verifyAdminSeedCredentials(email, password) {
  const credential = await AdminSeedCredential.findOne({ email: String(email || '').toLowerCase(), active: true });

  if (!credential) {
    return false;
  }

  return bcrypt.compare(password, credential.passwordHash);
}
