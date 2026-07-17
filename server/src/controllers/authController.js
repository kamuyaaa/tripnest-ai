import User from '../models/User.js';
import { buildClientUrl, sendEmail } from '../services/emailService.js';
import generateToken from '../utils/generateToken.js';
import { createSecureToken, hashToken } from '../utils/tokens.js';
import { normalizeCurrency } from '../utils/currencies.js';
import Trip from '../models/Trip.js';
import Expense from '../models/Expense.js';
import Activity from '../models/Activity.js';
import Report from '../models/Report.js';

function publicUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    username: user.username,
    profilePicture: user.profilePicture,
    phoneNumber: user.phoneNumber,
    country: user.country,
    dateOfBirth: user.dateOfBirth,
    nationality: user.nationality,
    gender: user.gender,
    homeTown: user.homeTown,
    language: user.language,
    bio: user.bio,
    preferences: user.preferences,
    authProvider: user.authProvider,
    accountStatus: user.accountStatus,
    role: user.role,
    emailVerified: user.emailVerified,
    adminPasswordResetRequired: user.adminPasswordResetRequired,
  };
}

async function verifyGoogleCredential(credential) {
  const response = await fetch('https://oauth2.googleapis.com/tokeninfo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ id_token: credential }),
  });

  if (!response.ok) {
    return null;
  }

  const profile = await response.json();
  const expectedClientId = process.env.GOOGLE_CLIENT_ID;

  if (expectedClientId && profile.aud !== expectedClientId) {
    return null;
  }

  if (profile.email_verified !== true && profile.email_verified !== 'true') {
    return null;
  }

  return profile;
}

export async function register(req, res, next) {
  try {
    const { fullName, email, password, country } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Full name, email, and password are required' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const passwordHash = await User.hashPassword(password);
    const verification = createSecureToken();
    const user = await User.create({ fullName, email, passwordHash, country, verificationTokenHash: verification.hash });

    const verifyUrl = buildClientUrl(`/verify-email?token=${verification.token}`);
    await sendEmail({
      to: email,
      subject: 'Verify your TripNest AI account',
      text: `Verify your account: ${verifyUrl}`,
      html: `<p>Welcome to TripNest AI.</p><p><a href="${verifyUrl}">Verify your account</a></p>`,
      actor: user._id,
    });

    res.status(201).json({
      user: publicUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.accountStatus !== 'active') {
      return res.status(401).json({ message: 'Invalid or inactive user' });
    }

    res.json({
      user: publicUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
}

export async function googleAuth(req, res, next) {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: 'Google credential is required' });
    }

    const googleProfile = await verifyGoogleCredential(credential);

    if (!googleProfile) {
      return res.status(401).json({ message: 'Could not verify Google account' });
    }

    let user = await User.findOne({ email: googleProfile.email });

    if (!user) {
      user = await User.create({
        fullName: googleProfile.name || googleProfile.email.split('@')[0],
        email: googleProfile.email,
        profilePicture: googleProfile.picture || '',
        authProvider: 'google',
        googleId: googleProfile.sub,
      });
    } else {
      if (user.accountStatus !== 'active') {
        return res.status(401).json({ message: 'Invalid or inactive user' });
      }

      user.authProvider = user.authProvider || 'google';
      user.googleId = user.googleId || googleProfile.sub;
      user.profilePicture = user.profilePicture || googleProfile.picture || '';
      await user.save();
    }

    res.json({
      user: publicUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function updateProfile(req, res, next) {
  try {
    const allowedFields = [
      'fullName',
      'phoneNumber',
      'country',
      'dateOfBirth',
      'nationality',
      'gender',
      'homeTown',
      'language',
      'bio',
      'profilePicture',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        req.user[field] = req.body[field];
      }
    });

    if (req.body.preferences) {
      const nextPreferences = {
        ...req.body.preferences,
      };
      if (req.body.preferences.currency) {
        nextPreferences.currency = normalizeCurrency(req.body.preferences.currency, req.user.preferences?.currency || 'KES');
      }
      req.user.preferences = {
        ...((req.user.preferences?.toObject?.() ?? req.user.preferences) || {}),
        ...nextPreferences,
        notifications: {
          ...((req.user.preferences?.notifications?.toObject?.() ?? req.user.preferences?.notifications) || {}),
          ...nextPreferences.notifications,
        },
      };
    }

    await req.user.save();
    res.json({ user: publicUser(req.user) });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    if (!req.user.passwordHash || !(await req.user.comparePassword(currentPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    req.user.passwordHash = await User.hashPassword(newPassword);
    await req.user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req, res, next) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (user) {
      const reset = createSecureToken();
      user.passwordResetTokenHash = reset.hash;
      user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const resetUrl = buildClientUrl(`/forgot-password?token=${reset.token}`);
      await sendEmail({
        to: user.email,
        subject: 'Reset your TripNest AI password',
        text: `Reset your password: ${resetUrl}`,
        html: `<p>Use this secure link to reset your password:</p><p><a href="${resetUrl}">Reset password</a></p>`,
        actor: user._id,
      });
    }

    res.json({ message: 'If an account exists for this email, a reset link will be sent shortly.' });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ message: 'Reset token and new password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await User.findOne({
      passwordResetTokenHash: hashToken(token),
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    user.passwordHash = await User.hashPassword(password);
    user.passwordResetTokenHash = '';
    user.passwordResetExpires = null;
    await user.save();

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    next(error);
  }
}

export async function verifyEmail(req, res) {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ message: 'Verification token is required' });
  }

  const user = await User.findOne({ verificationTokenHash: hashToken(token) });
  if (!user) {
    return res.status(400).json({ message: 'Invalid verification token' });
  }

  user.emailVerified = true;
  user.verificationTokenHash = '';
  await user.save();

  res.json({ message: 'Email verified successfully' });
}

export async function deleteAccount(req, res, next) {
  try {
    const userId = req.user._id;
    const ownedTrips = await Trip.find({ creator: userId }).select('_id');
    const ownedTripIds = ownedTrips.map((trip) => trip._id);

    await Promise.all([
      Expense.deleteMany({ $or: [{ paidBy: userId }, { trip: { $in: ownedTripIds } }, { 'splits.user': userId }] }),
      Trip.deleteMany({ _id: { $in: ownedTripIds } }),
      Trip.updateMany({ _id: { $nin: ownedTripIds } }, { $pull: { members: { user: userId } } }),
      Activity.deleteMany({ $or: [{ actor: userId }, { trip: { $in: ownedTripIds } }] }),
      Report.deleteMany({ generatedBy: userId }),
    ]);

    await User.deleteOne({ _id: userId });
    res.json({ message: 'Your account and associated data have been deleted.' });
  } catch (error) {
    next(error);
  }
}
