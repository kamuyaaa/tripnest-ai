export const currencies = [
  { code: 'USD', label: 'USD - US Dollar', locale: 'en-US' },
  { code: 'EUR', label: 'EUR - Euro', locale: 'de-DE' },
  { code: 'GBP', label: 'GBP - British Pound', locale: 'en-GB' },
  { code: 'KES', label: 'KES - Kenyan Shilling', locale: 'en-KE' },
  { code: 'CAD', label: 'CAD - Canadian Dollar', locale: 'en-CA' },
  { code: 'AUD', label: 'AUD - Australian Dollar', locale: 'en-AU' },
  { code: 'JPY', label: 'JPY - Japanese Yen', locale: 'ja-JP' },
  { code: 'CHF', label: 'CHF - Swiss Franc', locale: 'de-CH' },
  { code: 'ZAR', label: 'ZAR - South African Rand', locale: 'en-ZA' },
  { code: 'NGN', label: 'NGN - Nigerian Naira', locale: 'en-NG' },
  { code: 'INR', label: 'INR - Indian Rupee', locale: 'en-IN' },
];

export function formatCurrency(amount, currency = 'KES') {
  const code = String(currency || 'KES').toUpperCase();
  const locale = currencies.find((item) => item.code === code)?.locale || undefined;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    maximumFractionDigits: code === 'JPY' ? 0 : 2,
  }).format(Number(amount || 0));
}
