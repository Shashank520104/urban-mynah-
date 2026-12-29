import { Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { readStore, writeStore } from '../config/db.js';
import {
  AuthRequest,
  JWT_EXPIRES_IN,
  JWT_SECRET,
  JwtPayload,
} from '../middlewares/authMiddleware.js';
import { User, toPublicUser } from '../models/userModel.js';
import { sendLoginAlertEmail, sendWelcomeEmail } from '../services/emailService.js';

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, password } = req.body as {
    name?: string;
    email?: string;
    password?: string;
  };

  if (!name || !email || !password) {
    res.status(400).json({
      success: false,
      message: 'Name, email, and password are required.',
    });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long.',
    });
    return;
  }

  const store = readStore();
  const normalizedEmail = email.toLowerCase().trim();
  const exists = store.users.some((u) => u.email.toLowerCase() === normalizedEmail);

  if (exists) {
    res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    });
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser: User = {
    id: `usr-${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: 'USER',
    createdAt: new Date().toISOString(),
  };

  store.users.push(newUser);
  writeStore(store);

  void sendWelcomeEmail(newUser);

  res.status(201).json({
    success: true,
    message: 'User registered successfully.',
    data: toPublicUser(newUser),
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  if (!email || !password) {
    res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    });
    return;
  }

  const store = readStore();
  const normalizedEmail = email.toLowerCase().trim();
  const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
    return;
  }

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
    return;
  }

  const sessionId = crypto.randomUUID();
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
  store.sessions = store.sessions.filter(
    (s) => new Date(s.createdAt).getTime() > oneDayAgo
  );
  store.sessions.push({
    sessionId,
    userId: user.id,
    createdAt: new Date().toISOString(),
  });
  writeStore(store);

  const payload: JwtPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    sessionId,
  };

  const options: SignOptions = {
    expiresIn: JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };

  const token = jwt.sign(payload, JWT_SECRET, options);

  void sendLoginAlertEmail(user);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    token,
    data: toPublicUser(user),
  });
}

export function getProfile(req: AuthRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Unauthorized.' });
    return;
  }

  const store = readStore();
  const user = store.users.find((u) => u.id === req.user?.id);
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  res.status(200).json({
    success: true,
    data: toPublicUser(user),
  });
}

export function logout(req: AuthRequest, res: Response): void {
  if (req.user?.sessionId) {
    const store = readStore();
    store.sessions = store.sessions.filter(
      (s) => s.sessionId !== req.user?.sessionId
    );
    writeStore(store);
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}
