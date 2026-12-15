import { verifyAccessToken } from '../utils/crypto.js';
import { db } from '../database/knex.js';

export async function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Missing access token' } });
  }
  const token = auth.slice(7);
  try {
    const decoded = verifyAccessToken(token);
    const user = await db('users').where('id', decoded.sub).where('status', 'active').first();
    if (!user) {
      return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'User not found or inactive' } });
    }
    req.user = { id: user.id, name: user.name, phone: user.phone, email: user.email, roles: decoded.roles || [] };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired access token' } });
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
    if (!allowedRoles.some((r) => req.user.roles.includes(r))) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Insufficient role' } });
    }
    next();
  };
}

export function optionalAuthenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return next();
  const token = auth.slice(7);
  try {
    const decoded = verifyAccessToken(token);
    req.user = { id: decoded.sub, roles: decoded.roles || [] };
  } catch (err) {
    // ignore, treat as unauthenticated
  }
  next();
}
