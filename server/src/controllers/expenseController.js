import Expense from '../models/Expense.js';
import DebtSettlement from '../models/DebtSettlement.js';
import Trip from '../models/Trip.js';
import { logActivity } from '../services/activityService.js';
import { convertMoney, getExchangeRate } from '../services/currencyService.js';
import { normalizeCurrency } from '../utils/currencies.js';
import { joinedMemberIds, notifyUsers } from '../services/notificationService.js';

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

function computeBalances(expenses, acceptedSettlements = []) {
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
  acceptedSettlements.forEach((settlement) => {
    const from = String(settlement.fromUser._id || settlement.fromUser);
    const to = String(settlement.toUser._id || settlement.toUser);
    const amount = Number(settlement.amount || 0);
    const fromBalance = balances.find((item) => item.user === from);
    const toBalance = balances.find((item) => item.user === to);
    if (fromBalance) fromBalance.balance = roundMoney(fromBalance.balance + amount);
    if (toBalance) toBalance.balance = roundMoney(toBalance.balance - amount);
  });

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

async function presentExpenseData({ expenses, settlements = [], tripCurrency, displayCurrency }) {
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
  const balances = computeBalances(expenses, settlements.filter((settlement) => settlement.status === 'accepted'));

  return {
    expenses: convertedExpenses,
    balances: balances.balances.map((item) => ({ ...item, displayBalance: convertAmount(item.balance), displayCurrency })),
    debts: balances.debts.map((item) => ({ ...item, displayAmount: convertAmount(item.amount), displayCurrency })),
    settlements,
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

    const [expenses, settlements] = await Promise.all([
      Expense.find({ trip: trip._id }).sort({ createdAt: -1 }).populate('paidBy', 'fullName email').populate('splits.user', 'fullName email'),
      DebtSettlement.find({ trip: trip._id }).sort({ createdAt: -1 }).populate('fromUser toUser', 'fullName email'),
    ]);
    const tripCurrency = normalizeCurrency(trip.currency || 'KES');
    const displayCurrency = normalizeCurrency(req.user.preferences?.currency || tripCurrency);
    res.json(await presentExpenseData({ expenses, settlements, tripCurrency, displayCurrency }));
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

    const { description, amount, currency, category = 'other', splitType = 'equal', participantIds = [], splits = [] } = req.body;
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
    // Equal expenses are split across actual joined members, not planned
    // groupSize or invited members who have not joined the trip.
    const joinedParticipantIds = trip.members
      .filter((member) => member.status === 'joined' && member.user)
      .map((member) => String(member.user));
    const requestedParticipantIds = [...new Set(participantIds.map(String))]
      .filter((id) => joinedParticipantIds.includes(id));
    const eligibleParticipantIds = requestedParticipantIds.length ? requestedParticipantIds : joinedParticipantIds;
    const calculatedSplits = calculateSplits({ amount: converted.amount, splitType, participantIds: eligibleParticipantIds, splits: convertedSplits });
    const expense = await Expense.create({
      trip: trip._id,
      description,
      category,
      amount: converted.amount,
      currency: tripCurrency,
      originalAmount: Number(amount),
      originalCurrency,
      exchangeRate: converted.rate,
      paidBy: req.user._id,
      splitType,
      splits: calculatedSplits,
    });
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'expense_added', message: `Added expense: ${description}` });
    await notifyUsers({ recipients: joinedMemberIds(trip).filter((id) => String(id) !== String(req.user._id)), actor: req.user._id, trip: trip._id, type: 'expense_added', title: 'New expense added', message: `${req.user.fullName} added ${description} to ${trip.tripName}.` });

    res.status(201).json({ expense });
  } catch (error) {
    if (error.message?.includes('split') || error.message?.includes('Expense') || error.message?.includes('participant')) {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const expense = await Expense.findById(req.params.expenseId);
    if (!expense) return res.status(404).json({ message: 'Expense not found' });
    const trip = await findAccessibleTrip(expense.trip, req.user._id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(expense.paidBy) !== String(req.user._id) && String(trip.creator) !== String(req.user._id)) return res.status(403).json({ message: 'Only the payer or trip owner can update this expense' });
    if (req.body.description !== undefined) expense.description = String(req.body.description).trim();
    if (req.body.category !== undefined) expense.category = String(req.body.category).trim().toLowerCase() || 'other';
    await expense.save();
    await notifyUsers({ recipients: joinedMemberIds(trip).filter((id) => String(id) !== String(req.user._id)), actor: req.user._id, trip: trip._id, type: 'expense_updated', title: 'Expense updated', message: `${req.user.fullName} updated an expense in ${trip.tripName}.` });
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'expense_updated', message: `Updated expense in ${trip.tripName}` });
    res.json({ expense });
  } catch (error) { next(error); }
}

export async function deleteExpense(req, res, next) {
  try {
    const expense = await Expense.findById(req.params.expenseId);
    if (!expense) return res.status(404).json({ message: 'Expense not found' });
    const trip = await findAccessibleTrip(expense.trip, req.user._id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(expense.paidBy) !== String(req.user._id) && String(trip.creator) !== String(req.user._id)) return res.status(403).json({ message: 'Only the payer or trip owner can delete this expense' });
    await expense.deleteOne();
    await notifyUsers({ recipients: joinedMemberIds(trip).filter((id) => String(id) !== String(req.user._id)), actor: req.user._id, trip: trip._id, type: 'expense_deleted', title: 'Expense deleted', message: `${req.user.fullName} deleted an expense from ${trip.tripName}.` });
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'expense_deleted', message: `Deleted expense from ${trip.tripName}` });
    res.json({ message: 'Expense deleted' });
  } catch (error) { next(error); }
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

export async function requestDebtSettlement(req, res, next) {
  try {
    const trip = await findAccessibleTrip(req.params.tripId, req.user._id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    const { toUser, method = 'other' } = req.body;
    const expenses = await Expense.find({ trip: trip._id });
    const acceptedSettlements = await DebtSettlement.find({ trip: trip._id, status: 'accepted' });
    const debt = computeBalances(expenses, acceptedSettlements).debts.find((item) => String(item.from) === String(req.user._id) && String(item.to) === String(toUser));
    if (!debt) return res.status(400).json({ message: 'There is no outstanding balance to settle with this member.' });

    const existingRequest = await DebtSettlement.findOne({ trip: trip._id, fromUser: req.user._id, toUser, status: 'pending' });
    if (existingRequest) return res.status(409).json({ message: 'A settlement request for this balance is already awaiting confirmation.' });

    const settlement = await DebtSettlement.create({ trip: trip._id, fromUser: req.user._id, toUser, amount: debt.amount, method });
    await notifyUsers({ recipients: [toUser], actor: req.user._id, trip: trip._id, type: 'debt_settlement_requested', title: 'Settlement confirmation needed', message: `${req.user.fullName} says they settled ${debt.amount} via ${method === 'mpesa' ? 'M-Pesa' : method}. Review and accept it in the trip expenses.`, metadata: { settlementId: String(settlement._id) } });
    res.status(201).json({ settlement });
  } catch (error) { next(error); }
}

export async function acceptDebtSettlement(req, res, next) {
  try {
    const settlement = await DebtSettlement.findById(req.params.settlementId);
    if (!settlement) return res.status(404).json({ message: 'Settlement request not found' });
    if (String(settlement.toUser) !== String(req.user._id)) return res.status(403).json({ message: 'Only the member owed can accept this settlement.' });
    if (settlement.status !== 'pending') return res.status(400).json({ message: 'This settlement request has already been processed.' });

    settlement.status = 'accepted';
    settlement.acceptedAt = new Date();
    await settlement.save();
    await notifyUsers({ recipients: [settlement.fromUser], actor: req.user._id, trip: settlement.trip, type: 'debt_settlement_accepted', title: 'Settlement accepted', message: `${req.user.fullName} accepted your settlement confirmation. Your trip balance has been updated.`, metadata: { settlementId: String(settlement._id) } });
    res.json({ settlement });
  } catch (error) { next(error); }
}

export async function declineDebtSettlement(req, res, next) {
  try {
    const settlement = await DebtSettlement.findById(req.params.settlementId);
    if (!settlement) return res.status(404).json({ message: 'Settlement request not found' });
    if (String(settlement.toUser) !== String(req.user._id)) return res.status(403).json({ message: 'Only the member owed can decline this settlement.' });
    if (settlement.status !== 'pending') return res.status(400).json({ message: 'This settlement request has already been processed.' });

    settlement.status = 'declined';
    await settlement.save();
    await notifyUsers({ recipients: [settlement.fromUser], actor: req.user._id, trip: settlement.trip, type: 'debt_settlement_declined', title: 'Settlement declined', message: `${req.user.fullName} could not confirm your settlement payment. The balance remains outstanding.`, metadata: { settlementId: String(settlement._id) } });
    res.json({ settlement });
  } catch (error) { next(error); }
}
