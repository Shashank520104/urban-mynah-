import nodemailer from 'nodemailer';
import { Order } from '../models/orderModel.js';

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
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
    `Namaste ${order.customerDetails?.name || 'Patron'},\n\n` +
    `Thank you for your order with Urban Mynah Studio!\n` +
    `Order ID: ${order.id}\n` +
    `Total: ₹${order.totalAmount} (${order.paymentMethod} - ${order.paymentStatus})\n\n` +
    `Items:\n${itemsText}\n\n` +
    `We will notify you once your handcrafted pieces are shipped.\n` +
    `Warm regards,\nUrban Mynah Studio`;

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[Email Preview] To: ${toEmail} | ${subject}`);
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject,
      text,
    });
  } catch (err) {
    console.error('Failed to send confirmation email:', err);
  }
}

export async function sendOrderStatusEmail(
  toEmail: string | undefined,
  order: Order
): Promise<void> {
  if (!toEmail) return;

  const subject = `Urban Mynah Order ${order.id} — ${order.orderStatus}`;
  const text =
    `Namaste ${order.customerDetails?.name || 'Patron'},\n\n` +
    `Your Urban Mynah order (${order.id}) status is now: ${order.orderStatus}.\n` +
    `Total: ₹${order.totalAmount}\n\n` +
    `Warm regards,\nUrban Mynah Studio`;

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[Email Preview] To: ${toEmail} | ${subject}`);
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject,
      text,
    });
  } catch (err) {
    console.error('Failed to send status update email:', err);
  }
}
