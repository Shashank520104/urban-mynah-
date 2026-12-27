import { Response } from 'express';
import { readStore, writeStore } from '../config/db.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';
import {
  CustomerDetails,
  Order,
  OrderItem,
  OrderStatus,
} from '../models/orderModel.js';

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
  const { items, paymentMethod, customerDetails } = req.body as {
    items?: OrderItem[];
    paymentMethod?: string;
    customerDetails?: CustomerDetails;
  };

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ success: false, message: 'Cart items are required' });
    return;
  }

  const totalAmount = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const method = paymentMethod || 'UPI';

  const newOrder: Order = {
    id: `ORD-${Date.now()}`,
    userId: req.user?.id,
    customerDetails,
    items,
    totalAmount,
    paymentMethod: method,
    paymentStatus: method === 'COD' ? 'PENDING' : 'PAID',
    orderStatus: 'PENDING',
    createdAt: new Date().toISOString(),
  };

  const store = readStore();
  store.orders.push(newOrder);
  writeStore(store);

  res.status(201).json({ success: true, order: newOrder });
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

  res.status(200).json({
    success: true,
    message: `Order ${id} updated to ${orderStatus}.`,
    order,
  });
}
