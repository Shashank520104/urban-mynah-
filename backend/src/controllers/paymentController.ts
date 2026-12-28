import crypto from 'crypto';
import { Request, Response } from 'express';
import Razorpay from 'razorpay';

function getRazorpayClient(): { client: Razorpay; keyId: string; secret: string } | null {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) {
    return null;
  }
  return {
    client: new Razorpay({ key_id: keyId, key_secret: secret }),
    keyId,
    secret,
  };
}

export function getUpiConfig(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    upiId: process.env.UPI_ID || '7019061213@kotakbank',
    payeeName: process.env.UPI_PAYEE_NAME || 'Urban Mynah Studio',
  });
}

export async function createPaymentOrder(
  req: Request,
  res: Response
): Promise<void> {
  const { amount } = req.body as { amount?: number };
  const numericAmount = Number(amount);

  if (!numericAmount || Number.isNaN(numericAmount) || numericAmount <= 0) {
    res.status(400).json({
      success: false,
      message: 'Valid positive amount is required.',
    });
    return;
  }

  const amountInPaise = Math.round(numericAmount * 100);
  const razorpay = getRazorpayClient();

  if (!razorpay) {
    res.status(200).json({
      success: true,
      mode: 'dev',
      keyId: 'rzp_test_dev',
      orderId: `order_dev_${Date.now()}`,
      amount: amountInPaise,
      currency: 'INR',
    });
    return;
  }

  try {
    const order = await razorpay.client.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
    });

    res.status(200).json({
      success: true,
      mode: 'live',
      keyId: razorpay.keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch {
    res.status(500).json({
      success: false,
      message: 'Failed to create Razorpay payment order.',
    });
  }
}

export function verifyPayment(req: Request, res: Response): void {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    req.body as {
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

  if (!razorpay_order_id || !razorpay_payment_id) {
    res.status(400).json({
      success: false,
      verified: false,
      message: 'Payment order ID and payment ID are required.',
    });
    return;
  }

  const razorpay = getRazorpayClient();

  if (!razorpay) {
    res.status(200).json({
      success: true,
      verified: true,
      mode: 'dev',
      paymentId: razorpay_payment_id,
    });
    return;
  }

  if (!razorpay_signature) {
    res.status(400).json({
      success: false,
      verified: false,
      message: 'Payment signature is required.',
    });
    return;
  }

  const expectedSignature = crypto
    .createHmac('sha256', razorpay.secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    res.status(400).json({
      success: false,
      verified: false,
      message: 'Invalid payment signature.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    verified: true,
    mode: 'live',
    paymentId: razorpay_payment_id,
  });
}
