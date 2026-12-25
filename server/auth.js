import crypto from 'node:crypto';
import { readDb, writeDb } from './db.js';

export const SESSION_COOKIE = 'folioforge_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export function createSession(userId) {
  const db = readDb();
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.expiresAt > now);
  db.sessions.push({
    token,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_TTL_MS
  });
  writeDb(db);
  return token;
}

export function destroySession(token) {
  if (!token) return;
  const db = readDb();
  const before = db.sessions.length;
  db.sessions = db.sessions.filter((s) => s.token !== token);
  if (db.sessions.length !== before) {
    writeDb(db);
  }
}

export function getUserFromToken(token) {
  if (!token) return null;
  const db = readDb();
  const now = Date.now();
  const session = db.sessions.find((s) => s.token === token && s.expiresAt > now);
  if (!session) return null;
  return db.users.find((u) => u.id === session.userId) || null;
}

function isHttpsRequest(req) {
  return Boolean(req?.secure || req?.headers?.['x-forwarded-proto'] === 'https');
}

export function setSessionCookie(res, token, req) {
  const https = isHttpsRequest(req);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: https ? 'none' : 'lax',
    secure: https,
    path: '/',
    maxAge: SESSION_TTL_MS
  });
}

export function clearSessionCookie(res, req) {
  const https = isHttpsRequest(req);
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: https ? 'none' : 'lax',
    secure: https,
    path: '/'
  });
}

export function attachAuth(req, _res, next) {
  const token = req.cookies?.[SESSION_COOKIE];
  req.user = getUserFromToken(token);
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
  next();
}
