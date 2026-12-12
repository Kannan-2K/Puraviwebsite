import nodemailer from 'nodemailer';
import { BRAND_CONFIG } from '@puravi/shared';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
});

export async function sendOtpEmail(email: string, code: string): Promise<void> {
  if (env.NODE_ENV === 'test') return;
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: email,
      subject: `${BRAND_CONFIG.name} — Your Login OTP Code`,
      text: `Your ${BRAND_CONFIG.name} verification code is: ${code}. It expires in 10 minutes. Do not share this code with anyone.`,
      html: `<div style="font-family:sans-serif;background:#0A0A0B;color:#F4F4F5;padding:24px;">
        <h2 style="color:#D9FF00;margin:0 0 12px;">${BRAND_CONFIG.name}</h2>
        <p>Your one-time verification code is:</p>
        <p style="font-size:28px;font-weight:bold;letter-spacing:4px;color:#D9FF00;">${code}</p>
        <p style="color:#A1A1AA;font-size:13px;">Expires in 10 minutes. If you did not request this, ignore this email.</p>
      </div>`,
    });
  } catch (err) {
    logger.error({ err }, 'Failed to send OTP email');
  }
}

export async function sendOrderConfirmationEmail(params: {
  email: string;
  orderNumber: string;
  totalPaise: number;
  customerName: string;
}): Promise<void> {
  if (env.NODE_ENV === 'test') return;
  const totalInr = (params.totalPaise / 100).toFixed(2);
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: params.email,
      subject: `${BRAND_CONFIG.name} — Order Confirmed (${params.orderNumber})`,
      text: `Hey ${params.customerName}, your order ${params.orderNumber} for ₹${totalInr} is confirmed!`,
      html: `<div style="font-family:sans-serif;background:#0A0A0B;color:#F4F4F5;padding:24px;">
        <h2 style="color:#D9FF00;margin:0 0 12px;">${BRAND_CONFIG.name}</h2>
        <p>Hey ${params.customerName},</p>
        <p>Your order <strong>${params.orderNumber}</strong> for <strong>₹${totalInr}</strong> is confirmed and being prepped.</p>
        <p style="color:#A1A1AA;font-size:13px;">Track your order anytime from your ${BRAND_CONFIG.name} account.</p>
      </div>`,
    });
  } catch (err) {
    logger.error({ err, orderNumber: params.orderNumber }, 'Failed to send order confirmation email');
  }
}

export async function sendVerificationEmail(params: {
  email: string;
  name: string;
  verifyUrl: string;
}): Promise<void> {
  if (env.NODE_ENV === 'test') return;
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: params.email,
      subject: `${BRAND_CONFIG.name} — Confirm Your Email Address`,
      text: `Hey ${params.name}, confirm your ${BRAND_CONFIG.name} account by visiting: ${params.verifyUrl} (expires in 24 hours).`,
      html: `<div style="font-family:sans-serif;background:#0A0A0B;color:#F4F4F5;padding:24px;">
        <h2 style="color:#D9FF00;margin:0 0 12px;">${BRAND_CONFIG.name}</h2>
        <p>Hey ${params.name},</p>
        <p>Click the button below to confirm your email address and activate your account:</p>
        <p style="margin:24px 0;">
          <a href="${params.verifyUrl}" style="background:#D9FF00;color:#0A0A0B;padding:12px 24px;text-decoration:none;font-weight:bold;text-transform:uppercase;">
            Confirm Email
          </a>
        </p>
        <p style="color:#A1A1AA;font-size:12px;">Or copy this link: ${params.verifyUrl}</p>
        <p style="color:#A1A1AA;font-size:12px;">This link expires in 24 hours.</p>
      </div>`,
    });
  } catch (err) {
    logger.error({ err }, 'Failed to send verification email');
  }
}
