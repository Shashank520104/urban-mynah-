import { Response } from 'express';
import { readStore, writeStore } from '../config/db.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';
import {
  CustomerDetails,
  Order,
  OrderItem,
  OrderStatus,
} from '../models/orderModel.js';
import {
  sendOrderConfirmationEmail,
  sendOrderStatusEmail,
} from '../services/emailService.js';

const VALID_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'SHIPPED',
  'DELIVERED',
];

export function getOrders(_req: AuthRequest, res: Response): void {
  const store = readStore();
  const orders = [...store.orders].reverse();
  res.json({ success: true, count: orders.length, orders });
}

export function getMyOrders(req: AuthRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Unauthorized.' });
    return;
  }

  const store = readStore();
  const myOrders = store.orders
    .filter((o) => o.userId === req.user?.id)
    .reverse();

  res.json({ success: true, count: myOrders.length, orders: myOrders });
}

export function createOrder(req: AuthRequest, res: Response): void {
  const { items, paymentMethod, paymentId, utrNumber, customerDetails } =
    req.body as {
      items?: OrderItem[];
      paymentMethod?: string;
      paymentId?: string;
      utrNumber?: string;
      customerDetails?: CustomerDetails;
    };

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ success: false, message: 'Cart items are required' });
    return;
  }

  const method = paymentMethod || 'UPI';
  if (method !== 'UPI') {
    res.status(400).json({
      success: false,
      message: 'Only UPI payment is accepted.',
    });
    return;
  }

  if (
    customerDetails?.phone &&
    !/^\d{10}$/.test(customerDetails.phone.trim())
  ) {
    res.status(400).json({
      success: false,
      message: 'Please enter a valid 10-digit mobile number (numbers only).',
    });
    return;
  }

  const cleanUtr = utrNumber?.trim();

  if (!paymentId && (!cleanUtr || cleanUtr.length < 8)) {
    res.status(400).json({
      success: false,
      message: 'Valid UPI UTR / Transaction ID (min 8 characters) is required.',
    });
    return;
  }

  const store = readStore();

  if (
    cleanUtr &&
    store.orders.some(
      (o) => o.utrNumber && o.utrNumber.toLowerCase() === cleanUtr.toLowerCase()
    )
  ) {
    res.status(409).json({
      success: false,
      message: 'This UTR / Transaction ID has already been used.',
    });
    return;
  }

  const verifiedItems: OrderItem[] = [];
  for (const item of items) {
    const qty = Number(item.quantity);
    if (!item.productId || Number.isNaN(qty) || qty < 1) {
      res.status(400).json({
        success: false,
        message: 'Each item must have a valid productId and positive quantity.',
      });
      return;
    }

    const catalogProduct = store.products.find((p) => p.id === item.productId);
    if (!catalogProduct) {
      res.status(400).json({
        success: false,
        message: `Product '${item.productId}' not found in catalog.`,
      });
      return;
    }

    verifiedItems.push({
      productId: catalogProduct.id,
      name: catalogProduct.name,
      price: catalogProduct.price,
      quantity: Math.floor(qty),
    });
  }

  const totalAmount = verifiedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const newOrder: Order = {
    id: `ORD-${Date.now()}`,
    userId: req.user?.id,
    customerDetails,
    items: verifiedItems,
    totalAmount,
    paymentMethod: 'UPI',
    paymentId,
    utrNumber: cleanUtr,
    paymentStatus: paymentId ? 'PAID' : 'PENDING_VERIFICATION',
    orderStatus: 'PENDING',
    createdAt: new Date().toISOString(),
  };

  store.orders.push(newOrder);
  writeStore(store);

  const recipientEmail = customerDetails?.email || req.user?.email;
  void sendOrderConfirmationEmail(recipientEmail, newOrder);

  res.status(201).json({ success: true, order: newOrder });
}

export function verifyOrderPayment(req: AuthRequest, res: Response): void {
  const id = String(req.params.id);
  const store = readStore();
  const order = store.orders.find((o) => o.id === id);

  if (!order) {
    res.status(404).json({ success: false, message: 'Order not found.' });
    return;
  }

  order.paymentStatus = 'PAID';
  if (order.orderStatus === 'PENDING') {
    order.orderStatus = 'CONFIRMED';
  }
  writeStore(store);

  const orderUser = order.userId
    ? store.users.find((u) => u.id === order.userId)
    : undefined;
  const recipientEmail = order.customerDetails?.email || orderUser?.email;
  void sendOrderStatusEmail(recipientEmail, order);

  res.status(200).json({
    success: true,
    message: `Payment verified for ${id}.`,
    order,
  });
}

export function updateOrderStatus(req: AuthRequest, res: Response): void {
  const id = String(req.params.id);
  const { orderStatus } = req.body as { orderStatus?: OrderStatus };

  if (!orderStatus || !VALID_STATUSES.includes(orderStatus)) {
    res.status(400).json({
      success: false,
      message: `Invalid status. Allowed: ${VALID_STATUSES.join(', ')}`,
    });
    return;
  }

  const store = readStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) {
    res.status(404).json({ success: false, message: 'Order not found.' });
    return;
  }

  order.orderStatus = orderStatus;
  if (orderStatus === 'DELIVERED') {
    order.paymentStatus = 'PAID';
  }
  writeStore(store);

  const orderUser = order.userId
    ? store.users.find((u) => u.id === order.userId)
    : undefined;
  const recipientEmail = order.customerDetails?.email || orderUser?.email;
  void sendOrderStatusEmail(recipientEmail, order);

  res.status(200).json({
    success: true,
    message: `Order ${id} updated to ${orderStatus}.`,
    order,
  });
}
