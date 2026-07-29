import Activity from '../models/Activity.js';
import Expense from '../models/Expense.js';
import Report from '../models/Report.js';
import Trip from '../models/Trip.js';
import User from '../models/User.js';
import { verifyAdminSeedCredentials } from '../services/adminSeed.js';
import generateToken from '../utils/generateToken.js';
import { logActivity } from '../services/activityService.js';

function adminUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    username: user.username,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    adminPasswordResetRequired: user.adminPasswordResetRequired,
  };
}

export async function adminLogin(req, res, next) {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Username or email and password are required' });
    }

    const lookup = identifier.includes('@')
      ? { email: identifier.toLowerCase() }
      : { username: identifier };
    const user = await User.findOne({ ...lookup, role: 'admin' });

    if (!user || user.accountStatus !== 'active' || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    res.json({ user: adminUser(user), token: generateToken(user._id) });
  } catch (error) {
    next(error);
  }
}

export async function createAdmin(req, res, next) {
  try {
    const { seedEmail, seedPassword, fullName, email, username, password } = req.body;

    if (!seedEmail || !seedPassword || !fullName || !email || !username || !password) {
      return res.status(400).json({ message: 'Seed credentials and new admin details are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Admin password must be at least 8 characters' });
    }

    if (String(seedEmail).toLowerCase() === String(email).toLowerCase()) {
      return res.status(400).json({ message: 'Create a personal admin account with an email different from the seed email' });
    }

    const authorized = await verifyAdminSeedCredentials(seedEmail, seedPassword);
    if (!authorized) {
      return res.status(401).json({ message: 'Seed admin credentials could not be verified' });
    }

    const existing = await User.findOne({ $or: [{ email: String(email).toLowerCase() }, { username }] });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email or username already exists' });
    }

    const user = await User.create({
      fullName,
      email: String(email).toLowerCase(),
      username,
      passwordHash: await User.hashPassword(password),
      role: 'admin',
      emailVerified: true,
      adminPasswordResetRequired: false,
    });

    await logActivity({
      actor: user._id,
      type: 'admin_created',
      message: `Administrator account created for ${user.email}`,
      metadata: { authorizedBySeedEmail: String(seedEmail).toLowerCase() },
    });

    res.status(201).json({ user: adminUser(user), token: generateToken(user._id) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email or username already exists' });
    }
    next(error);
  }
}

export async function updateAdminCredentials(req, res, next) {
  try {
    const { fullName, username, email, password } = req.body;

    if (!username || !email) {
      return res.status(400).json({ message: 'Username and email are required' });
    }

    if (password && password.length < 8) {
      return res.status(400).json({ message: 'Admin password must be at least 8 characters' });
    }

    const existing = await User.findOne({
      _id: { $ne: req.user._id },
      $or: [{ email: String(email).toLowerCase() }, { username }],
    });
    if (existing) {
      return res.status(409).json({ message: 'Username or email is already in use' });
    }

    req.user.fullName = fullName || req.user.fullName;
    req.user.username = username;
    req.user.email = email.toLowerCase();
    if (password) {
      req.user.passwordHash = await User.hashPassword(password);
    }
    req.user.adminPasswordResetRequired = false;
    await req.user.save();

    await logActivity({ actor: req.user._id, type: 'user_updated', message: 'Admin credentials updated' });
    res.json({ user: adminUser(req.user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Username or email is already in use' });
    }
    next(error);
  }
}

export async function listUsers(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const query = search
      ? { $or: [{ fullName: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }, { username: new RegExp(search, 'i') }] }
      : {};
    const users = await User.find(query).sort({ createdAt: -1 }).limit(200);
    res.json({ users: users.map(adminUser) });
  } catch (error) {
    next(error);
  }
}

export async function updateUser(req, res, next) {
  try {
    const { fullName, accountStatus } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (fullName !== undefined) user.fullName = fullName;
    if (accountStatus && ['active', 'disabled'].includes(accountStatus)) user.accountStatus = accountStatus;
    await user.save();

    await logActivity({ actor: req.user._id, type: 'user_updated', message: `Updated ${user.email}` });
    res.json({ user: adminUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function deleteUser(req, res, next) {
  try {
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ message: 'You cannot delete your own admin account' });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await logActivity({ actor: req.user._id, type: 'user_updated', message: `Deleted ${user.email}` });
    res.json({ message: 'User deleted' });
  } catch (error) {
    next(error);
  }
}

export async function listReports(_req, res, next) {
  try {
    const reports = await Report.find().sort({ createdAt: -1 }).limit(100).populate('generatedBy', 'fullName email');
    res.json({ reports });
  } catch (error) {
    next(error);
  }
}

export async function listActivity(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const [activity, total] = await Promise.all([
      Activity.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('actor', 'fullName email').populate('trip', 'tripName destination'),
      Activity.countDocuments(),
    ]);
    res.json({ activity, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) { next(error); }
}

export async function adminStats(_req, res, next) {
  try {
    const [users, activeTrips, trips, expenses, reports, activity] = await Promise.all([
      User.countDocuments(),
      Trip.countDocuments({ status: 'active' }),
      Trip.countDocuments(),
      Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      Report.countDocuments(),
      Activity.find().sort({ createdAt: -1 }).limit(25).populate('actor', 'fullName email').populate('trip', 'tripName destination'),
    ]);

    res.json({
      stats: {
        users,
        activeTrips,
        trips,
        totalExpenses: expenses[0]?.total || 0,
        reports,
      },
      activity,
    });
  } catch (error) {
    next(error);
  }
}
