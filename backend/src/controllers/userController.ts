import { Response } from 'express';
import { readStore, writeStore } from '../config/db.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';
import { Role, toPublicUser } from '../models/userModel.js';

const VALID_ROLES: Role[] = ['ADMIN', 'MANAGER', 'USER'];

export function getAllUsersList(_req: AuthRequest, res: Response): void {
  const store = readStore();
  const users = store.users.map(toPublicUser);
  res.status(200).json({
    success: true,
    count: users.length,
    data: users,
  });
}

export function changeUserRole(req: AuthRequest, res: Response): void {
  const id = String(req.params.id);
  const { role } = req.body as { role?: Role };

  if (!role || !VALID_ROLES.includes(role)) {
    res.status(400).json({
      success: false,
      message: `Invalid role. Allowed roles: ${VALID_ROLES.join(', ')}`,
    });
    return;
  }

  if (req.user?.id === id && role !== 'ADMIN') {
    res.status(400).json({
      success: false,
      message: 'You cannot remove your own ADMIN role.',
    });
    return;
  }

  const store = readStore();
  const user = store.users.find((u) => u.id === id);
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  user.role = role;
  writeStore(store);

  res.status(200).json({
    success: true,
    message: `User role updated to ${role}.`,
    data: toPublicUser(user),
  });
}

export function getManagerDashboard(req: AuthRequest, res: Response): void {
  const store = readStore();
  res.status(200).json({
    success: true,
    message: `Studio Reports: ${store.orders.length} total orders, ${store.products.length} active products.`,
    accessedBy: req.user,
  });
}

export function getUserDashboard(req: AuthRequest, res: Response): void {
  res.status(200).json({
    success: true,
    message: 'Welcome to the User Dashboard.',
    accessedBy: req.user,
  });
}
