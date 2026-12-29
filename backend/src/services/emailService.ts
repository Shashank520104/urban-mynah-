import nodemailer, { Transporter } from 'nodemailer';
import { Order } from '../models/orderModel.js';
import { User } from '../models/userModel.js';

let cachedTransporter: Transporter | null = null;
let cachedConfigKey = '';

function getTransporter(): Transporter | null {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  const configKey = `${host}:${port}:${user}`;
  if (cachedTransporter && cachedConfigKey === configKey) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    pool: true,
    maxConnections: 3,
    maxMessages: 50,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: { user, pass },
  });
  cachedConfigKey = configKey;

  return cachedTransporter;
}

async function deliverEmail(
  toEmail: string | undefined,
  subject: string,
  text: string,
  html?: string
): Promise<void> {
  if (!toEmail) return;

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[Email Preview] To: ${toEmail} | ${subject}`);
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Urban Mynah Studio" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject,
      text,
      html,
    });
  } catch (err) {
    console.error(`Failed to send email (${subject}):`, err);
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  const siteUrl = process.env.FRONTEND_URL || 'https://urban-mynah.vercel.app';
  return `
    <div style="background-color:#F7F5F0;padding:32px 16px;font-family:'Times New Roman',Times,Georgia,serif;color:#1C1C1A;">
      <div style="max-width:580px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E5E2DC;padding:32px;">
        <div style="border-bottom:1px solid #E5E2DC;padding-bottom:16px;margin-bottom:24px;">
          <div style="font-size:20px;font-weight:bold;letter-spacing:3px;color:#1C1C1A;">URBAN MYNAH</div>
          <div style="font-size:11px;letter-spacing:2px;color:#666662;margin-top:4px;text-transform:uppercase;">Walls Hold Stories</div>
        </div>
        <h2 style="font-size:18px;font-weight:bold;margin:0 0 16px 0;color:#1C1C1A;">${escapeHtml(title)}</h2>
        ${bodyHtml}
        <div style="border-top:1px solid #E5E2DC;margin-top:28px;padding-top:16px;font-size:12px;color:#666662;line-height:1.6;">
          <div>Need assistance? Reply to <a href="mailto:urbanmynah1805@gmail.com" style="color:#1C1C1A;">urbanmynah1805@gmail.com</a> or WhatsApp +91 70190 61213.</div>
          <div style="margin-top:4px;">Visit us: <a href="${escapeHtml(siteUrl)}" style="color:#1C1C1A;">${escapeHtml(siteUrl)}</a></div>
          <div style="margin-top:8px;">Warm regards,<br/>Urban Mynah Studio</div>
        </div>
      </div>
    </div>
  `;
}

export async function sendWelcomeEmail(user: Pick<User, 'name' | 'email'>): Promise<void> {
  const safeName = escapeHtml(user.name || 'Customer');
  const safeEmail = escapeHtml(user.email);
  const subject = 'Welcome to Urban Mynah Studio — Your Account Is Ready';

  const text =
    `Namaste ${user.name || 'Customer'},\n\n` +
    `Welcome to Urban Mynah Studio! Your account (${user.email}) has been registered successfully.\n\n` +
    `How Urban Mynah Works:\n` +
    `1. Explore Handcrafted Pieces: Browse dreamcatchers, wall hangings, bookmarks, and mixed-media art made in India.\n` +
    `2. Custom Requests: Need specific colours, crystals, or sizes? Use "Request Customisation" on the website.\n` +
    `3. Simple UPI Checkout: Add items to your bag, scan our studio UPI QR code, and submit your 12-digit UTR number to confirm.\n` +
    `4. Craft & Dispatch: Pieces are handcrafted in 5-7 business days, and we share a video preview on WhatsApp before insured pan-India shipping.\n\n` +
    `Warm regards,\nUrban Mynah Studio\nEmail: urbanmynah1805@gmail.com | WhatsApp: +91 70190 61213`;

  const bodyHtml = `
    <p style="font-size:14px;line-height:1.7;margin:0 0 14px 0;">Namaste ${safeName},</p>
    <p style="font-size:14px;line-height:1.7;margin:0 0 16px 0;">
      Thank you for creating an account with <strong>Urban Mynah Studio</strong> using <strong>${safeEmail}</strong>. Your account is now active.
    </p>
    <div style="background-color:#FAF9F7;border:1px solid #EAE6DF;padding:16px;margin:0 0 18px 0;">
      <div style="font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:10px;">How Our Studio Works</div>
      <ol style="font-size:13px;line-height:1.7;margin:0;padding-left:18px;color:#333330;">
        <li><strong>Browse Collections:</strong> Explore handcrafted dreamcatchers, wall hangings, bookmarks, and studio pieces.</li>
        <li><strong>Custom Orders:</strong> Use <em>Request Customisation</em> anytime to pick your preferred size, crystal, and colours.</li>
        <li><strong>Direct UPI Checkout:</strong> Scan our official studio UPI QR code at checkout and enter your 12-digit UTR reference.</li>
        <li><strong>Preview Before Dispatch:</strong> Every piece is crafted in 5–7 business days with a WhatsApp video preview before insured shipping across India.</li>
      </ol>
    </div>
    <p style="font-size:13px;line-height:1.6;margin:0;color:#444440;">
      You can sign in anytime to track your orders and customisation requests.
    </p>
  `;

  await deliverEmail(
    user.email,
    subject,
    text,
    wrapEmailLayout('Welcome to Urban Mynah Studio', bodyHtml)
  );
}

export async function sendLoginAlertEmail(user: Pick<User, 'name' | 'email'>): Promise<void> {
  const safeName = escapeHtml(user.name || 'Customer');
  const safeEmail = escapeHtml(user.email);
  const loginTime = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const subject = 'Urban Mynah Studio — New Sign-In to Your Account';

  const text =
    `Namaste ${user.name || 'Customer'},\n\n` +
    `A new sign-in was recorded for your Urban Mynah Studio account (${user.email}) on ${loginTime} IST.\n\n` +
    `From your account, you can:\n` +
    `- Browse and purchase handcrafted dreamcatchers and wall decor via UPI QR checkout\n` +
    `- View your order history and payment/dispatch status\n` +
    `- Submit customisation requests tailored to your space\n\n` +
    `If you did not perform this sign-in, please contact us immediately at urbanmynah1805@gmail.com or WhatsApp +91 70190 61213.\n\n` +
    `Warm regards,\nUrban Mynah Studio`;

  const bodyHtml = `
    <p style="font-size:14px;line-height:1.7;margin:0 0 14px 0;">Namaste ${safeName},</p>
    <p style="font-size:14px;line-height:1.7;margin:0 0 16px 0;">
      You have successfully signed in to your <strong>Urban Mynah Studio</strong> account (<strong>${safeEmail}</strong>).
    </p>
    <div style="background-color:#FAF9F7;border:1px solid #EAE6DF;padding:14px 16px;margin:0 0 18px 0;font-size:13px;line-height:1.6;">
      <div><strong>Sign-In Time:</strong> ${escapeHtml(loginTime)} IST</div>
      <div style="margin-top:6px;"><strong>What You Can Do:</strong> Shop handcrafted collections, submit custom piece requests, and track your UPI orders and dispatch updates.</div>
    </div>
    <p style="font-size:12px;line-height:1.6;margin:0;color:#666662;">
      If this sign-in was not made by you, please reach out to us immediately at urbanmynah1805@gmail.com.
    </p>
  `;

  await deliverEmail(
    user.email,
    subject,
    text,
    wrapEmailLayout('Account Sign-In Confirmation', bodyHtml)
  );
}

export async function sendPasswordResetOtpEmail(
  user: Pick<User, 'name' | 'email'>,
  otp: string
): Promise<void> {
  const safeName = escapeHtml(user.name || 'Customer');
  const safeOtp = escapeHtml(otp);
  const subject = 'Urban Mynah Studio — Password Reset Code';

  const text =
    `Namaste ${user.name || 'Customer'},\n\n` +
    `We received a request to reset the password for your Urban Mynah Studio account (${user.email}).\n\n` +
    `Your 6-digit verification code is: ${otp}\n` +
    `This code is valid for 10 minutes.\n\n` +
    `If you did not request a password reset, you can safely ignore this email.\n\n` +
    `Warm regards,\nUrban Mynah Studio`;

  const bodyHtml = `
    <p style="font-size:14px;line-height:1.7;margin:0 0 14px 0;">Namaste ${safeName},</p>
    <p style="font-size:14px;line-height:1.7;margin:0 0 16px 0;">
      We received a request to reset your <strong>Urban Mynah Studio</strong> password. Enter the verification code below on the website to set a new password:
    </p>
    <div style="background-color:#FAF9F7;border:1px solid #EAE6DF;padding:18px;text-align:center;margin:0 0 18px 0;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#666662;margin-bottom:6px;">Password Reset Code</div>
      <div style="font-size:26px;font-weight:bold;letter-spacing:6px;color:#1C1C1A;">${safeOtp}</div>
      <div style="font-size:11px;color:#666662;margin-top:6px;">Valid for 10 minutes</div>
    </div>
    <p style="font-size:12px;line-height:1.6;margin:0;color:#666662;">
      If you did not request this change, you can safely ignore this email — your password will remain unchanged.
    </p>
  `;

  await deliverEmail(
    user.email,
    subject,
    text,
    wrapEmailLayout('Reset Your Password', bodyHtml)
  );
}

export async function sendOrderConfirmationEmail(
  toEmail: string | undefined,
  order: Order
): Promise<void> {
  if (!toEmail) return;

  const subject = `Urban Mynah Order Confirmed — ${order.id}`;
  const itemsText = order.items
    .map((i) => `- ${i.name} x${i.quantity} (₹${i.price * i.quantity})`)
    .join('\n');

  const text =
    `Namaste ${order.customerDetails?.name || 'Customer'},\n\n` +
    `Thank you for your order with Urban Mynah Studio!\n` +
    `Order ID: ${order.id}\n` +
    `Total: ₹${order.totalAmount} (${order.paymentMethod} - ${order.paymentStatus})\n\n` +
    `Items:\n${itemsText}\n\n` +
    `We will notify you once your handcrafted pieces are shipped.\n` +
    `Warm regards,\nUrban Mynah Studio`;

  await deliverEmail(toEmail, subject, text);
}

export async function sendOrderStatusEmail(
  toEmail: string | undefined,
  order: Order
): Promise<void> {
  if (!toEmail) return;

  const subject = `Urban Mynah Order ${order.id} — ${order.orderStatus}`;
  const text =
    `Namaste ${order.customerDetails?.name || 'Customer'},\n\n` +
    `Your Urban Mynah order (${order.id}) status is now: ${order.orderStatus}.\n` +
    `Total: ₹${order.totalAmount}\n\n` +
    `Warm regards,\nUrban Mynah Studio`;

  await deliverEmail(toEmail, subject, text);
}
