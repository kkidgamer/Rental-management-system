import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export async function hashPassword(password) {
  return argon2.hash(password, {
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
    type: argon2.argon2id,
  });
}

export async function verifyPassword(hash, password) {
  return argon2.verify(hash, password);
}

function loadKey(envVar, fallbackGenerate) {
  const val = process.env[envVar];
  if (val) return val;
  const { generateKeyPairSync } = crypto;
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  return { publicKey: publicKey.export({ type: 'spki', format: 'pem' }), privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
}

const keys = loadKey('JWT_PRIVATE_KEY');

export const JWT_PRIVATE_KEY = typeof keys === 'string' ? keys : keys.privateKey;
export const JWT_PUBLIC_KEY = typeof keys === 'string' ? (process.env.JWT_PUBLIC_KEY || '') : keys.publicKey;

export function signAccessToken(payload) {
  return jwt.sign(payload, JWT_PRIVATE_KEY, { algorithm: 'RS256', expiresIn: process.env.ACCESS_TOKEN_TTL || '15m' });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, JWT_PUBLIC_KEY, { algorithms: ['RS256'] });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, JWT_PRIVATE_KEY, { algorithm: 'RS256', expiresIn: process.env.REFRESH_TOKEN_TTL || '7d' });
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function normalizeKenyanPhone(phone) {
  let p = phone.replace(/[\s\-]/g, '');
  if (p.startsWith('+254')) return p;
  if (p.startsWith('254')) return '+' + p;
  if (p.startsWith('0')) return '+254' + p.slice(1);
  if (p.startsWith('7') || p.startsWith('1')) return '+254' + p;
  return p;
}
