import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { readStore } from '../config/db.js';
import { Role } from '../models/userModel.js';

export interface JwtPayload {
  id: string;
  email: string;
  role: Role;
  sessionId: string;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export const JWT_SECRET =
  process.env.JWT_SECRET || 'urban_mynah_stage1_dev_secret_key';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

export function verifyToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    const store = readStore();
    const active = store.sessions.some((s) => s.sessionId === decoded.sessionId);

    if (!active) {
      res.status(401).json({
        success: false,
        message: 'Session expired or logged out. Please sign in again.',
      });
      return;
    }

    req.user = decoded;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
}

export function optionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
      const store = readStore();
      const active = store.sessions.some((s) => s.sessionId === decoded.sessionId);
      if (active) {
        req.user = decoded;
      }
    } catch {
      req.user = undefined;
    }
  }
  next();
}

export function authorizeRoles(...allowedRoles: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized. Please login first.',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Forbidden. Role '${req.user.role}' cannot access this resource.`,
      });
      return;
    }

    next();
  };
}
