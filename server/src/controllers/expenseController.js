import Expense from '../models/Expense.js';
import Trip from '../models/Trip.js';
import { logActivity } from '../services/activityService.js';
import { convertMoney, getExchangeRate } from '../services/currencyService.js';
import { normalizeCurrency } from '../utils/currencies.js';

async function findAccessibleTrip(tripId, userId) {
  return Trip.findOne({ _id: tripId, $or: [{ creator: userId }, { 'members.user': userId }] });
}

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function calculateSplits({ amount, splitType, participantIds, splits = [] }) {
  const total = Number(amount);

  if (!Number.isFinite(total) || total <= 0) {
    throw new Error('Expense amount must be greater than zero');
  }

  if (!participantIds.length) {
    throw new Error('At least one participant is required');
  }

  if (splitType === 'equal') {
    const perPerson = roundMoney(total / participantIds.length);
    const calculated = participantIds.map((user, index) => ({
      user,
      amount: index === participantIds.length - 1 ? roundMoney(total - perPerson * (participantIds.length - 1)) : perPerson,
      percentage: roundMoney(100 / participantIds.length),
    }));
    return calculated;
  }

  if (splitType === 'percentage') {
    const percentageTotal = splits.reduce((sum, split) => sum + Number(split.percentage || 0), 0);
    if (Math.abs(percentageTotal - 100) > 0.01) {
      throw new Error('Percentage splits must add up to 100');
    }
    return splits.map((split) => ({
      user: split.user,
      amount: roundMoney((total * Number(split.percentage)) / 100),
      percentage: Number(split.percentage),
    }));
  }

  const customTotal = splits.reduce((sum, split) => sum + Number(split.amount || 0), 0);
  if (Math.abs(customTotal - total) > 0.01) {
    throw new Error('Custom splits must add up to the expense total');
  }

  return splits.map((split) => ({ user: split.user, amount: roundMoney(split.amount), percentage: roundMoney((Number(split.amount) / total) * 100) }));
}

function computeBalances(expenses) {
  const paid = new Map();
  const owed = new Map();

  expenses.forEach((expense) => {
    const payer = String(expense.paidBy._id || expense.paidBy);
    paid.set(payer, roundMoney((paid.get(payer) || 0) + expense.amount));
    expense.splits.forEach((split) => {
      const user = String(split.user._id || split.user);
      owed.set(user, roundMoney((owed.get(user) || 0) + split.amount));
    });
  });

  const users = Array.from(new Set([...paid.keys(), ...owed.keys()]));
  const balances = users.map((user) => ({ user, balance: roundMoney((paid.get(user) || 0) - (owed.get(user) || 0)) }));
  const creditors = balances.filter((item) => item.balance > 0).sort((a, b) => b.balance - a.balance);
  const debtors = balances.filter((item) => item.balance < 0).sort((a, b) => a.balance - b.balance);
  const debts = [];

  debtors.forEach((debtor) => {
    let remaining = Math.abs(debtor.balance);
    creditors.forEach((creditor) => {
      if (remaining <= 0 || creditor.balance <= 0) return;
      const amount = roundMoney(Math.min(remaining, creditor.balance));
      if (amount > 0) {
        debts.push({ from: debtor.user, to: creditor.user, amount });
        remaining = roundMoney(remaining - amount);
        creditor.balance = roundMoney(creditor.balance - amount);
      }
    });
  });

  return { balances, debts };
}

async function presentExpenseData({ expenses, tripCurrency, displayCurrency }) {
  const rate = await getExchangeRate(tripCurrency, displayCurrency);
  const convertAmount = (amount) => roundMoney(Number(amount || 0) * rate);
  const convertedExpenses = expenses.map((expense) => {
    const expenseObject = expense.toObject ? expense.toObject() : expense;
    return {
      ...expenseObject,
      displayAmount: convertAmount(expenseObject.amount),
      displayCurrency,
      displaySplits: expenseObject.splits.map((split) => ({
        ...split,
        displayAmount: convertAmount(split.amount),
        displayCurrency,
      })),
    };
  });
  const balances = computeBalances(expenses);

  return {
    expenses: convertedExpenses,
    balances: balances.balances.map((item) => ({ ...item, displayBalance: convertAmount(item.balance), displayCurrency })),
    debts: balances.debts.map((item) => ({ ...item, displayAmount: convertAmount(item.amount), displayCurrency })),
    tripCurrency,
    displayCurrency,
    exchangeRate: rate,
  };
}

export async function listExpenses(req, res, next) {
  try {
    const trip = await findAccessibleTrip(req.params.tripId, req.user._id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const expenses = await Expense.find({ trip: trip._id }).sort({ createdAt: -1 }).populate('paidBy', 'fullName email').populate('splits.user', 'fullName email');
    const tripCurrency = normalizeCurrency(trip.currency || 'KES');
    const displayCurrency = normalizeCurrency(req.user.preferences?.currency || tripCurrency);
    res.json(await presentExpenseData({ expenses, tripCurrency, displayCurrency }));
  } catch (error) {
    next(error);
  }
}

export async function addExpense(req, res, next) {
  try {
    const trip = await findAccessibleTrip(req.params.tripId, req.user._id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const { description, amount, currency, paidBy = req.user._id, splitType = 'equal', participantIds = [], splits = [] } = req.body;
    if (!description) {
      return res.status(400).json({ message: 'Expense description is required' });
    }

    const tripCurrency = normalizeCurrency(trip.currency || 'KES');
    const originalCurrency = normalizeCurrency(currency || req.user.preferences?.currency || tripCurrency);
    const converted = await convertMoney(amount, originalCurrency, tripCurrency);
    const convertedSplits = splits.map((split) => ({
      ...split,
      amount: split.amount !== undefined ? roundMoney(Number(split.amount) * converted.rate) : split.amount,
    }));
    const calculatedSplits = calculateSplits({ amount: converted.amount, splitType, participantIds, splits: convertedSplits });
    const expense = await Expense.create({
      trip: trip._id,
      description,
      amount: converted.amount,
      currency: tripCurrency,
      originalAmount: Number(amount),
      originalCurrency,
      exchangeRate: converted.rate,
      paidBy,
      splitType,
      splits: calculatedSplits,
    });
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'expense_added', message: `Added expense: ${description}` });

    res.status(201).json({ expense });
  } catch (error) {
    if (error.message?.includes('split') || error.message?.includes('Expense') || error.message?.includes('participant')) {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
}

export async function settleDebt(req, res, next) {
  try {
    const trip = await findAccessibleTrip(req.params.tripId, req.user._id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const { fromUser, toUser } = req.body;
    await Expense.updateMany(
      { trip: trip._id, paidBy: toUser, 'splits.user': fromUser },
      { $set: { 'splits.$[split].settled': true, 'splits.$[split].settledAt': new Date() } },
      { arrayFilters: [{ 'split.user': fromUser }] }
    );

    await logActivity({ actor: req.user._id, trip: trip._id, type: 'debt_settled', message: 'Marked debt as settled' });
    res.json({ message: 'Debt marked as settled' });
  } catch (error) {
    next(error);
  }
}
