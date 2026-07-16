import nodemailer from 'nodemailer';
import { logActivity } from './activityService.js';

function createTransport() {
  if (!process.env.SMTP_HOST) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        }
      : undefined,
  });
}

export async function sendEmail({ to, subject, text, html, actor = null, trip = null }) {
  const from = process.env.EMAIL_FROM || 'TripNest AI <no-reply@tripnest.local>';
  const transport = createTransport();

  if (!transport) {
    console.warn(`Email skipped for ${to}: SMTP_HOST is not configured`);
    return { sent: false, skipped: true, reason: 'SMTP is not configured' };
  }

  try {
    await transport.sendMail({ from, to, subject, text, html });
    await logActivity({ actor, trip, type: 'email_sent', message: `Email sent to ${to}`, metadata: { subject } });
    return { sent: true };
  } catch (error) {
    console.error('Email delivery failed:', error.message);
    return { sent: false, error: error.message };
  }
}

export function buildClientUrl(path) {
  const base = process.env.CLIENT_URL || 'http://localhost:5173';
  return `${base}${path}`;
}
