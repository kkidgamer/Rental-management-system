import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { db } from '../../database/knex.js';
import { hashPassword, verifyPassword, signAccessToken, signRefreshToken, hashToken, normalizeKenyanPhone, JWT_PUBLIC_KEY } from '../../utils/crypto.js';
import z from 'zod';

const registerBody = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().regex(/^\+254[17]\d{8}$/),
  email: z.string().email().optional(),
  password: z.string().min(8).max(128),
  accountType: z.enum(['seeker', 'lister']),
  advertiserCategory: z.enum(['landlord', 'agent', 'property_manager']).optional(),
  county: z.string().optional(),
  town: z.string().optional(),
});

const loginBody = z.object({
  phone: z.string().regex(/^\+254[17]\d{8}$/),
  password: z.string(),
  rememberMe: z.boolean().optional(),
});

function setRefreshCookie(res, token) {
  res.cookie('refresh_token', token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    domain: process.env.COOKIE_DOMAIN || undefined,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export async function register(req, res) {
  const parsed = registerBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { name, phone, email, password, accountType, advertiserCategory, county, town } = parsed.data;
  const normalized = normalizeKenyanPhone(phone);
  const existing = await db('users').where('phone', normalized).first();
  if (existing) {
    return res.status(409).json({ success: false, error: { code: 'USER_EXISTS', message: 'Phone already registered' } });
  }
  const passwordHash = await hashPassword(password);
  const [user] = await db('users')
    .insert({ name, phone: normalized, email: email || null, password_hash: passwordHash, roles: JSON.stringify([accountType]) })
    .returning(['id', 'name', 'phone', 'email']);
  if (accountType === 'lister') {
    await db('advertiser_profiles').insert({
      user_id: user.id,
      advertiser_type: advertiserCategory || 'landlord',
      verification_status: 'unverified',
    });
  }
  const accessToken = signAccessToken({ sub: user.id, roles: [accountType], sessionId: 'sess_' + crypto.randomUUID() });
  const refreshToken = signRefreshToken({ sub: user.id, sessionId: 'sess_' + crypto.randomUUID() });
  await db('sessions').insert({
    user_id: user.id,
    refresh_token_hash: hashToken(refreshToken),
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    user_agent: req.get('User-Agent') || null,
    ip: req.ip || null,
  });
  setRefreshCookie(res, refreshToken);
  return res.status(201).json({ success: true, data: { accessToken, user: { id: user.id, name: user.name, phone: user.phone, email: user.email, roles: [accountType] } } });
}

export async function login(req, res) {
  const parsed = loginBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { phone, password } = parsed.data;
  const normalized = normalizeKenyanPhone(phone);
  const user = await db('users').where('phone', normalized).first();
  if (!user || !(await verifyPassword(user.password_hash, password))) {
    return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid phone or password' } });
  }
  if (user.status !== 'active') {
    return res.status(403).json({ success: false, error: { code: 'ACCOUNT_LOCKED', message: 'Account is not active' } });
  }
  const roles = user.roles ? JSON.parse(user.roles) : [];
  const accessToken = signAccessToken({ sub: user.id, roles, sessionId: 'sess_' + crypto.randomUUID() });
  const refreshToken = signRefreshToken({ sub: user.id, sessionId: 'sess_' + crypto.randomUUID() });
  await db('sessions').insert({
    user_id: user.id,
    refresh_token_hash: hashToken(refreshToken),
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    user_agent: req.get('User-Agent') || null,
    ip: req.ip || null,
  });
  setRefreshCookie(res, refreshToken);
  return res.json({ success: true, data: { accessToken, user: { id: user.id, name: user.name, phone: user.phone, email: user.email, roles } } });
}

export async function logout(req, res) {
  const token = req.cookies.refresh_token;
  if (token) {
    await db('sessions').where('refresh_token_hash', hashToken(token)).update({ revoked_at: new Date() });
  }
  res.clearCookie('refresh_token', { path: '/' });
  return res.json({ success: true, data: { message: 'Logged out' } });
}

export async function refresh(req, res) {
  const token = req.cookies.refresh_token;
  if (!token) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'No refresh token' } });
  }
  try {
    // Use the same RSA keys that signed the token (imported from the crypto util),
    // not the raw env var (which is empty in dev when keys are generated ephemerally).
    const decoded = jwt.verify(token, JWT_PUBLIC_KEY, { algorithms: ['RS256'] });
    const session = await db('sessions').where('user_id', decoded.sub).where('refresh_token_hash', hashToken(token)).whereNull('revoked_at').first();
    if (!session || new Date(session.expires_at) < new Date()) {
      return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Refresh token invalid or expired' } });
    }
    const user = await db('users').where('id', decoded.sub).where('status', 'active').first();
    if (!user) {
      // Revoke the session so a stale/closed account can't refresh indefinitely.
      await db('sessions').where('id', session.id).update({ revoked_at: new Date() });
      return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'User not found or inactive' } });
    }
    await db('sessions').where('id', session.id).update({ revoked_at: new Date() });
    const roles = user.roles ? JSON.parse(user.roles) : [];
    const accessToken = signAccessToken({ sub: user.id, roles, sessionId: 'sess_' + crypto.randomUUID() });
    const newRefresh = signRefreshToken({ sub: user.id, sessionId: 'sess_' + crypto.randomUUID() });
    await db('sessions').insert({
      user_id: user.id,
      refresh_token_hash: hashToken(newRefresh),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      user_agent: req.get('User-Agent') || null,
      ip: req.ip || null,
    });
    setRefreshCookie(res, newRefresh);
    return res.json({ success: true, data: { accessToken } });
  } catch (err) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid refresh token' } });
  }
}
