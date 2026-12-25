import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  ROOT_DIR,
  UPLOADS_DIR,
  readDb,
  writeDb,
  hashPassword,
  verifyPassword,
  sanitizeUser,
  createEmptyPortfolio,
  ensureUniqueSlug,
  slugify
} from './db.js';
import {
  attachAuth,
  requireAuth,
  createSession,
  destroySession,
  setSessionCookie,
  clearSessionCookie,
  SESSION_COOKIE
} from './auth.js';
import {
  generateFullCopy,
  polishBullets,
  enhanceProject,
  suggestSkills,
  testGeminiKey
} from './aiEngine.js';
import { renderPortfolioHtml } from './portfolioRenderer.js';

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use(attachAuth);

// Serve uploaded user photos safely
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '7d',
    dotfiles: 'deny'
  })
);

// ── Health ───────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'FolioForge AI', port: PORT });
});

// ── Auth Routes ──────────────────────────────────────────────────────────────
app.get('/api/auth/me', (req, res) => {
  if (!req.user) return res.json({ user: null });
  return res.json({ user: sanitizeUser(req.user) });
});

app.post('/api/auth/signup', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (name.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const db = readDb();
  if (db.users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'An account with this email already exists. Try logging in.' });
  }

  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash: hashPassword(password),
    aiSettings: {
      provider: 'local',
      geminiApiKey: ''
    },
    createdAt: new Date().toISOString()
  };
  db.users.push(user);

  // Give new users a starter draft portfolio pre-filled with their name & email
  const starter = createEmptyPortfolio(user.id, {
    title: `${name} — Portfolio`,
    slug: ensureUniqueSlug(db, name),
    profile: {
      name,
      email,
      role: '',
      location: '',
      availability: 'Open to opportunities'
    }
  });
  db.portfolios.push(starter);
  writeDb(db);

  const token = createSession(user.id);
  setSessionCookie(res, token, req);
  return res.status(201).json({ user: sanitizeUser(user), starterPortfolioId: starter.id });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const db = readDb();
  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = createSession(user.id);
  setSessionCookie(res, token, req);
  return res.json({ user: sanitizeUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  destroySession(token);
  clearSessionCookie(res, req);
  return res.json({ ok: true });
});

// ── User & Free AI Settings ──────────────────────────────────────────────────
app.put('/api/settings', requireAuth, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
    user.name = req.body.name.trim();
  }
  if (!user.aiSettings) user.aiSettings = { provider: 'local', geminiApiKey: '' };

  if (req.body?.provider === 'local' || req.body?.provider === 'gemini') {
    user.aiSettings.provider = req.body.provider;
  }
  if (typeof req.body?.geminiApiKey === 'string') {
    user.aiSettings.geminiApiKey = req.body.geminiApiKey.trim();
  }
  if (req.body?.clearGeminiKey === true) {
    user.aiSettings.geminiApiKey = '';
    user.aiSettings.provider = 'local';
  }

  writeDb(db);
  return res.json({ user: sanitizeUser(user) });
});

app.post('/api/settings/test-gemini', requireAuth, async (req, res) => {
  const candidateKey = String(req.body?.geminiApiKey || req.user?.aiSettings?.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!candidateKey) {
    return res.status(400).json({ error: 'Please paste a free Gemini API key first.' });
  }
  try {
    const ok = await testGeminiKey(candidateKey);
    return res.json({ ok, model: 'gemini-helium' });
  } catch (err) {
    return res.status(400).json({ error: `Gemini connection failed: ${err.message}` });
  }
});

// ── Photo Upload ─────────────────────────────────────────────────────────────
app.post('/api/upload-photo', requireAuth, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/);
  if (!match) {
    return res.status(400).json({ error: 'Please upload a valid PNG, JPG, or WebP image.' });
  }
  const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
  const base64Data = match[3];
  const buffer = Buffer.from(base64Data, 'base64');

  if (buffer.length > 6 * 1024 * 1024) {
    return res.status(400).json({ error: 'Image must be smaller than 6 MB.' });
  }

  const filename = `${req.user.id.slice(0, 8)}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const filepath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(filepath, buffer);
  return res.status(201).json({ photoUrl: `/uploads/${filename}` });
});

// ── Portfolio CRUD ───────────────────────────────────────────────────────────
app.get('/api/portfolios', requireAuth, (req, res) => {
  const db = readDb();
  const list = db.portfolios
    .filter((p) => p.userId === req.user.id)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  return res.json({ portfolios: list });
});

app.get('/api/portfolios/check-slug', requireAuth, (req, res) => {
  const db = readDb();
  const raw = slugify(req.query.slug || 'portfolio');
  const excludeId = req.query.excludeId ? String(req.query.excludeId) : null;
  const taken = db.portfolios.some((p) => p.slug === raw && p.id !== excludeId);
  return res.json({ slug: raw, available: !taken });
});

app.post('/api/portfolios', requireAuth, (req, res) => {
  const db = readDb();
  const desiredTitle = String(req.body?.title || `${req.user.name} — Portfolio`).trim();
  const desiredSlug = req.body?.slug || req.body?.profile?.name || req.user.name;
  const portfolio = createEmptyPortfolio(req.user.id, {
    ...req.body,
    title: desiredTitle,
    slug: ensureUniqueSlug(db, desiredSlug),
    profile: {
      name: req.user.name,
      email: req.user.email,
      ...(req.body?.profile || {})
    }
  });
  db.portfolios.push(portfolio);
  writeDb(db);
  return res.status(201).json({ portfolio });
});

app.get('/api/portfolios/:id', requireAuth, (req, res) => {
  const db = readDb();
  const portfolio = db.portfolios.find((p) => p.id === req.params.id && p.userId === req.user.id);
  if (!portfolio) return res.status(404).json({ error: 'Portfolio not found.' });
  return res.json({ portfolio });
});

app.put('/api/portfolios/:id', requireAuth, (req, res) => {
  const db = readDb();
  const idx = db.portfolios.findIndex((p) => p.id === req.params.id && p.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Portfolio not found.' });

  const existing = db.portfolios[idx];
  const incoming = req.body || {};
  const nextSlug = ensureUniqueSlug(db, incoming.slug || existing.slug, existing.id);

  const updated = {
    ...existing,
    ...incoming,
    id: existing.id,
    userId: existing.userId,
    slug: nextSlug,
    views: existing.views || 0,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString()
  };

  db.portfolios[idx] = updated;
  writeDb(db);
  return res.json({ portfolio: updated });
});

app.post('/api/portfolios/:id/duplicate', requireAuth, (req, res) => {
  const db = readDb();
  const source = db.portfolios.find((p) => p.id === req.params.id && p.userId === req.user.id);
  if (!source) return res.status(404).json({ error: 'Portfolio not found.' });

  const copy = JSON.parse(JSON.stringify(source));
  copy.id = crypto.randomUUID();
  copy.title = `${source.title} (Copy)`;
  copy.slug = ensureUniqueSlug(db, `${source.slug}-copy`);
  copy.views = 0;
  copy.createdAt = new Date().toISOString();
  copy.updatedAt = copy.createdAt;
  db.portfolios.push(copy);
  writeDb(db);
  return res.status(201).json({ portfolio: copy });
});

app.delete('/api/portfolios/:id', requireAuth, (req, res) => {
  const db = readDb();
  const idx = db.portfolios.findIndex((p) => p.id === req.params.id && p.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Portfolio not found.' });
  db.portfolios.splice(idx, 1);
  writeDb(db);
  return res.json({ ok: true });
});

// Live preview render for Studio iframe
app.post('/api/portfolios/render-preview', requireAuth, (req, res) => {
  const portfolio = req.body?.portfolio;
  if (!portfolio) return res.status(400).json({ error: 'Missing portfolio payload.' });
  const html = renderPortfolioHtml(portfolio, { inlinePhotos: false });
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
});

// Standalone single-file HTML export (with uploaded photo inlined as data URI)
app.get('/api/portfolios/:id/export', requireAuth, (req, res) => {
  const db = readDb();
  const portfolio = db.portfolios.find((p) => p.id === req.params.id && p.userId === req.user.id);
  if (!portfolio) return res.status(404).json({ error: 'Portfolio not found.' });

  const html = renderPortfolioHtml(portfolio, { inlinePhotos: true });
  const filename = `${slugify(portfolio.slug || portfolio.profile?.name || 'portfolio')}.html`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.send(html);
});

// Public demo preview HTML endpoint for landing page showcase
app.get('/api/showcase/:template', (req, res) => {
  const db = readDb();
  const demo = db.portfolios.find((p) => p.slug === 'maya-lin') || db.portfolios[0];
  if (!demo) return res.status(404).send('Demo portfolio not found');
  const allowed = ['editorial', 'bento', 'terminal', 'studio'];
  const template = allowed.includes(req.params.template) ? req.params.template : 'editorial';
  const clone = JSON.parse(JSON.stringify(demo));
  clone.design.template = template;
  clone.design.colorMode = template === 'terminal' ? 'dark' : 'light';
  clone.design.fontPairing = template === 'terminal' ? 'tech' : template === 'bento' ? 'modern' : 'editorial';
  clone.design.accentColor =
    template === 'terminal' ? '#10B981' : template === 'studio' ? '#E11D48' : template === 'bento' ? '#2563EB' : '#4F46E5';
  const html = renderPortfolioHtml(clone, { inlinePhotos: false });
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
});

// ── AI Generation Endpoints (100% Free Local + Optional Gemini Key) ──────────
app.post('/api/ai/generate-copy', requireAuth, async (req, res) => {
  const result = await generateFullCopy(req.user, req.body || {});
  return res.json(result);
});

app.post('/api/ai/polish-bullets', requireAuth, async (req, res) => {
  const result = await polishBullets(req.user, req.body || {});
  return res.json(result);
});

app.post('/api/ai/enhance-project', requireAuth, async (req, res) => {
  const result = await enhanceProject(req.user, req.body || {});
  return res.json(result);
});

app.post('/api/ai/suggest-skills', requireAuth, async (req, res) => {
  const result = await suggestSkills(req.user, req.body || {});
  return res.json(result);
});

// ── Hosted Live Portfolio Website on Localhost ───────────────────────────────
app.get('/portfolio/:slug', (req, res) => {
  const db = readDb();
  const slug = slugify(req.params.slug);
  const portfolio = db.portfolios.find((p) => p.slug === slug);
  if (!portfolio) {
    return res.status(404).send(`<!doctype html>
<html lang="en">
<head><meta charset="UTF-8"/><title>Portfolio Not Found — FolioForge</title>
<style>body{font-family:Inter,system-ui,sans-serif;background:#f8fafc;color:#0f172a;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px;}
.card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:40px;max-width:440px;box-shadow:0 12px 30px -15px rgba(15,23,42,.1);}
a{display:inline-block;margin-top:20px;background:#4f46e5;color:#fff;padding:10px 20px;border-radius:999px;text-decoration:none;font-weight:600;font-size:14px;}</style></head>
<body><div class="card"><h1>Portfolio not found</h1><p style="color:#64748b">No portfolio is currently hosted at <code>/portfolio/${slug}</code>.</p><a href="/">Back to FolioForge</a></div></body>
</html>`);
  }

  // Increment view count quietly
  portfolio.views = (portfolio.views || 0) + 1;
  writeDb(db);

  const html = renderPortfolioHtml(portfolio, { inlinePhotos: false });
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
});

// ── Serve Built React SPA in Production ──────────────────────────────────────
const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/portfolio') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

readDb();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  FolioForge AI server running on http://0.0.0.0:${PORT}`);
  console.log(`  Demo portfolio hosted at     http://localhost:${PORT}/portfolio/maya-lin\n`);
});
