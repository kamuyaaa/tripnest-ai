import { normalizeCurrency } from '../utils/currencies.js';

const fallbackRatesToUsd = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.78,
  KES: 129,
  CAD: 1.36,
  AUD: 1.52,
  JPY: 157,
  CHF: 0.89,
  ZAR: 18.1,
  NGN: 1500,
  INR: 83.5,
};

const cache = new Map();

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

async function fetchRate(from, to) {
  const configuredUrl = process.env.EXCHANGE_RATE_API_URL;
  const url = configuredUrl
    ? configuredUrl.replace('{base}', from).replace('{target}', to)
    : `https://api.exchangerate.host/convert?from=${from}&to=${to}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Exchange-rate API responded with ${response.status}`);
  }

  const data = await response.json();
  const rate = Number(data.result || data.conversion_rate || data.rates?.[to]);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Exchange-rate API returned no usable conversion rate');
  }
  return rate;
}

export async function getExchangeRate(fromCurrency, toCurrency) {
  const from = normalizeCurrency(fromCurrency);
  const to = normalizeCurrency(toCurrency);

  if (from === to) {
    return 1;
  }

  const key = `${from}:${to}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.rate;
  }

  let rate;
  try {
    rate = await fetchRate(from, to);
  } catch (error) {
    console.warn(`Exchange-rate API unavailable, using fallback rates: ${error.message}`);
    const fromRate = fallbackRatesToUsd[from];
    const toRate = fallbackRatesToUsd[to];
    rate = Number.isFinite(fromRate) && Number.isFinite(toRate) ? toRate / fromRate : null;
  }

  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error(`Could not determine exchange rate from ${from} to ${to}`);
  }

  cache.set(key, { rate, expiresAt: Date.now() + 60 * 60 * 1000 });
  return rate;
}

export async function convertMoney(amount, fromCurrency, toCurrency) {
  const rate = await getExchangeRate(fromCurrency, toCurrency);
  return { amount: roundMoney(Number(amount) * rate), rate };
}

export async function convertMoneyFields(value, fromCurrency, toCurrency) {
  const converted = await convertMoney(value, fromCurrency, toCurrency);
  return { value: converted.amount, currency: normalizeCurrency(toCurrency), exchangeRate: converted.rate };
}
