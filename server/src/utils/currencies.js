export const supportedCurrencies = [
  { code: 'USD', name: 'US Dollar', locale: 'en-US' },
  { code: 'EUR', name: 'Euro', locale: 'de-DE' },
  { code: 'GBP', name: 'British Pound', locale: 'en-GB' },
  { code: 'KES', name: 'Kenyan Shilling', locale: 'en-KE' },
  { code: 'CAD', name: 'Canadian Dollar', locale: 'en-CA' },
  { code: 'AUD', name: 'Australian Dollar', locale: 'en-AU' },
  { code: 'JPY', name: 'Japanese Yen', locale: 'ja-JP' },
  { code: 'CHF', name: 'Swiss Franc', locale: 'de-CH' },
  { code: 'ZAR', name: 'South African Rand', locale: 'en-ZA' },
  { code: 'NGN', name: 'Nigerian Naira', locale: 'en-NG' },
  { code: 'INR', name: 'Indian Rupee', locale: 'en-IN' },
];

export function normalizeCurrency(currency, fallback = 'KES') {
  const code = String(currency || fallback).trim().toUpperCase();
  return supportedCurrencies.some((item) => item.code === code) ? code : fallback;
}
