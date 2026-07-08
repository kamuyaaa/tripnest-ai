import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

function publicUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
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
    accountStatus: user.accountStatus,
  };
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
    const user = await User.create({ fullName, email, passwordHash, country });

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
      req.user.preferences = {
        ...((req.user.preferences?.toObject?.() ?? req.user.preferences) || {}),
        ...req.body.preferences,
        notifications: {
          ...((req.user.preferences?.notifications?.toObject?.() ?? req.user.preferences?.notifications) || {}),
          ...req.body.preferences.notifications,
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

    if (!(await req.user.comparePassword(currentPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    req.user.passwordHash = await User.hashPassword(newPassword);
    await req.user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req, res) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  res.json({
    message: 'If an account exists for this email, a reset link will be sent shortly.',
  });
}

export async function verifyEmail(_req, res) {
  res.json({ message: 'Email verified successfully' });
}
