import { env } from '../config/env.js';

export async function sendPasswordResetEmail({ to, resetToken }) {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

  if (!hasSmtp) {
    return {
      sent: false,
      devMode: true,
      message: 'SMTP credentials are not configured; email delivery skipped.',
      ...(env.NODE_ENV !== 'production' ? { devResetUrl: resetUrl } : {}),
    };
  }

  // Placeholder for real SMTP transport (e.g. nodemailer) when SMTP_* env vars are provided
  return {
    sent: false,
    devMode: false,
    message: `SMTP transport not initialized for ${to}`,
  };
}
