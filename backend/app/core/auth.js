import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config.js';

export function hashPassword(plainText) {
  return bcrypt.hash(plainText, 10);
}

export function verifyPassword(plainText, hash) {
  return bcrypt.compare(plainText, hash);
}

export function signAdminToken(admin) {
  return jwt.sign(
    { sub: admin.id, login: admin.login, fullName: admin.fullName },
    config.jwtSecret,
    { expiresIn: '7d' },
  );
}

export function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Требуется авторизация администратора' });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.admin = { id: Number(payload.sub), login: payload.login, fullName: payload.fullName };
    return next();
  } catch {
    return res.status(401).json({ error: 'Недействительный или просроченный токен' });
  }
}
