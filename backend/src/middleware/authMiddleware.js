import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ message: 'Authentication required. Please sign in.' });
  }

  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      fullName: decoded.fullName,
    };
    return next();
  } catch {
    return res.status(401).json({ message: 'Session expired or invalid token. Please sign in again.' });
  }
}
