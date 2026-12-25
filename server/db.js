import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'db.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function slugify(input) {
  return String(input || 'portfolio')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'portfolio';
}

function createDemoAvatarSvg() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="720" viewBox="0 0 600 720">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1E293B"/>
        <stop offset="55%" stop-color="#312E81"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <radialGradient id="glow" cx="65%" cy="28%" r="52%">
        <stop offset="0%" stop-color="#818CF8" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#818CF8" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="coat" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#E2E8F0"/>
        <stop offset="100%" stop-color="#94A3B8"/>
      </linearGradient>
    </defs>
    <rect width="600" height="720" fill="url(#bg)"/>
    <rect width="600" height="720" fill="url(#glow)"/>
    <circle cx="480" cy="140" r="110" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
    <circle cx="110" cy="580" r="160" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.5"/>
    <g transform="translate(0, 40)">
      <ellipse cx="300" cy="645" rx="185" ry="155" fill="url(#coat)" opacity="0.92"/>
      <path d="M225 495 L300 580 L375 495 L395 680 L205 680 Z" fill="#0F172A" opacity="0.88"/>
      <rect x="264" y="388" width="72" height="102" rx="30" fill="#F1C7A6"/>
      <ellipse cx="300" cy="308" rx="92" ry="112" fill="#F5CFB0"/>
      <path d="M206 292 C202 204, 260 176, 305 178 C358 180, 398 214, 394 294 C382 252, 344 236, 298 238 C256 240, 224 260, 206 292 Z" fill="#1E1B4B"/>
      <ellipse cx="264" cy="312" rx="8" ry="10" fill="#0F172A"/>
      <ellipse cx="336" cy="312" rx="8" ry="10" fill="#0F172A"/>
      <path d="M276 364 Q300 382 324 364" fill="none" stroke="#9A5B47" stroke-width="5" stroke-linecap="round"/>
    </g>
    <text x="36" y="680" fill="rgba(255,255,255,0.68)" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="600" letter-spacing="2">DEMO PORTRAIT — REPLACE WITH YOUR PHOTO</text>
  </svg>`;
  const filename = 'demo-portrait.svg';
  const filepath = path.join(UPLOADS_DIR, filename);
  if (!fs.existsSync(filepath)) {
    fs.writeFileSync(filepath, svg, 'utf8');
  }
  return `/uploads/${filename}`;
}

export function createEmptyPortfolio(userId, overrides = {}) {
  const now = new Date().toISOString();
  const baseSlug = slugify(overrides.slug || overrides.profile?.name || 'my-portfolio');
  return {
    id: crypto.randomUUID(),
    userId,
    title: overrides.title || 'My Portfolio',
    slug: baseSlug,
    published: true,
    views: 0,
    createdAt: now,
    updatedAt: now,
    profile: {
      name: '',
      role: '',
      location: '',
      email: '',
      phone: '',
      availability: 'Open to opportunities',
      yearsExp: '3',
      photoUrl: '',
      photoShape: 'arch',
      extractedColor: '#4F46E5',
      rawNotes: '',
      socials: {
        github: '',
        linkedin: '',
        twitter: '',
        dribbble: '',
        website: ''
      },
      ...(overrides.profile || {})
    },
    ai: {
      tone: 'executive',
      heroHeadline: '',
      heroSubheadline: '',
      bio: '',
      recruiterPitch: '',
      highlights: [
        { value: '3+', label: 'Years Experience' },
        { value: '12+', label: 'Shipped Projects' },
        { value: '99%', label: 'Client Satisfaction' }
      ],
      lastGeneratedAt: null,
      providerUsed: 'local',
      ...(overrides.ai || {})
    },
    experience: overrides.experience || [],
    education: overrides.education || [],
    projects: overrides.projects || [],
    skills: overrides.skills || {
      core: [],
      tools: [],
      soft: []
    },
    design: {
      template: 'editorial',
      colorMode: 'light',
      accentColor: '#4F46E5',
      fontPairing: 'editorial',
      sections: {
        stats: true,
        about: true,
        experience: true,
        projects: true,
        skills: true,
        education: true,
        contact: true
      },
      ...(overrides.design || {})
    }
  };
}

function createInitialDb() {
  const demoAvatarUrl = createDemoAvatarSvg();
  const demoUserId = 'demo-user-0001';
  const now = new Date().toISOString();

  const demoPortfolio = createEmptyPortfolio(demoUserId, {
    id: 'demo-portfolio-0001',
    title: 'Maya Lin — Product & AI Engineer',
    slug: 'maya-lin',
    views: 128,
    profile: {
      name: 'Maya Lin',
      role: 'Senior Product & AI Engineer',
      location: 'San Francisco, CA',
      email: 'maya@example.com',
      phone: '+1 (415) 555-0194',
      availability: 'Open to select roles',
      yearsExp: '7',
      photoUrl: demoAvatarUrl,
      photoShape: 'arch',
      extractedColor: '#4F46E5',
      rawNotes:
        'I build fast, human-centered web applications and AI workflows. Led frontend architecture for a SaaS analytics platform scaling to 120k monthly users, cut API latency by 48%, and shipped open-source developer tools.',
      socials: {
        github: 'https://github.com/mayalin',
        linkedin: 'https://linkedin.com/in/mayalin',
        twitter: 'https://x.com/mayalin',
        dribbble: '',
        website: 'https://mayalin.dev'
      }
    },
    ai: {
      tone: 'executive',
      heroHeadline: 'Designing calm, resilient software powered by practical AI.',
      heroSubheadline:
        'Senior Product & AI Engineer with 7+ years turning ambiguous product ideas into high-velocity web platforms used by 120,000+ people.',
      bio: 'I partner with founders and engineering teams to ship software that feels effortless on the surface and rock-solid underneath. Over the past seven years, I have focused on full-stack TypeScript systems, responsive design systems, and applied AI interfaces that save real teams hours every week.\n\nWhether architecting a real-time analytics workspace from zero to one or trimming critical-path latency in half, I measure success by adoption, clarity, and craft.',
      recruiterPitch: 'Full-stack product engineer specializing in React, Node.js, and production AI UX.',
      highlights: [
        { value: '120k+', label: 'Monthly Active Users' },
        { value: '48%', label: 'Latency Reduced' },
        { value: '7+ yrs', label: 'Product Engineering' }
      ],
      lastGeneratedAt: now,
      providerUsed: 'local'
    },
    experience: [
      {
        id: 'exp-1',
        role: 'Senior Product Engineer',
        company: 'Northstar Analytics',
        location: 'San Francisco, CA',
        period: '2023 — Present',
        bullets: [
          'Architected a modular React & Node.js dashboard engine serving 120k+ monthly users with 99.96% uptime.',
          'Reduced p95 API latency by 48% through streaming query caching and payload compression.',
          'Led the AI Copilot launch end-to-end, lifting weekly team retention by 31%.'
        ]
      },
      {
        id: 'exp-2',
        role: 'Full-Stack Software Engineer',
        company: 'Relay Labs',
        location: 'Seattle, WA',
        period: '2020 — 2023',
        bullets: [
          'Built a multi-tenant design system adopted across 6 web products, cutting UI delivery time by 40%.',
          'Implemented real-time collaborative editing and role-based access controls for enterprise accounts.'
        ]
      }
    ],
    education: [
      {
        id: 'edu-1',
        degree: 'B.S. in Computer Science',
        school: 'University of Washington',
        period: '2016 — 2020',
        note: 'Focus on Human-Computer Interaction & Distributed Systems'
      }
    ],
    projects: [
      {
        id: 'proj-1',
        title: 'PulseBoard',
        category: 'SaaS Platform',
        tagline: 'Real-time product telemetry workspace for lean engineering teams.',
        description:
          'Designed and built an instant-loading analytics dashboard with customizable bento widgets, automated anomaly summaries, and sub-100ms filter transitions.',
        tech: ['React', 'Node.js', 'Tailwind CSS', 'PostgreSQL'],
        metric: '3.4x faster incident triage',
        liveUrl: 'https://example.com/pulseboard',
        repoUrl: 'https://github.com/mayalin/pulseboard'
      },
      {
        id: 'proj-2',
        title: 'PromptCanvas',
        category: 'AI Developer Tool',
        tagline: 'Visual prompt evaluation and structured output studio.',
        description:
          'Created an open-source local workspace for testing LLM prompt variants side-by-side with JSON schema validation, latency diffs, and markdown export.',
        tech: ['TypeScript', 'Vite', 'Gemini API'],
        metric: '4.2k GitHub stars',
        liveUrl: 'https://example.com/promptcanvas',
        repoUrl: 'https://github.com/mayalin/promptcanvas'
      },
      {
        id: 'proj-3',
        title: 'SnapType UI',
        category: 'Design System',
        tagline: 'Accessible editorial component primitives for web apps.',
        description:
          'Authored 36 WCAG-compliant UI components with zero runtime CSS overhead, keyboard-first navigation, and interactive documentation.',
        tech: ['React', 'CSS Variables', 'Storybook'],
        metric: 'Adopted by 18 teams',
        liveUrl: 'https://example.com/snaptype',
        repoUrl: 'https://github.com/mayalin/snaptype'
      }
    ],
    skills: {
      core: ['React & TypeScript', 'Node.js & Express', 'System Architecture', 'Applied AI & LLMs', 'REST & GraphQL'],
      tools: ['Vite', 'Tailwind CSS', 'PostgreSQL', 'Docker', 'GitHub Actions', 'Figma'],
      soft: ['Technical Leadership', 'Product Strategy', 'Cross-Functional Execution', 'Mentoring']
    },
    design: {
      template: 'editorial',
      colorMode: 'light',
      accentColor: '#4F46E5',
      fontPairing: 'editorial',
      sections: {
        stats: true,
        about: true,
        experience: true,
        projects: true,
        skills: true,
        education: true,
        contact: true
      }
    }
  });

  demoPortfolio.id = 'demo-portfolio-0001';

  return {
    users: [
      {
        id: demoUserId,
        name: 'Maya Lin',
        email: 'demo@folioforge.local',
        passwordHash: hashPassword('DemoPass123!'),
        aiSettings: {
          provider: 'local',
          geminiApiKey: ''
        },
        createdAt: now
      }
    ],
    sessions: [],
    portfolios: [demoPortfolio]
  };
}

let dbCache = null;

export function readDb() {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DB_PATH)) {
    const seeded = createInitialDb();
    writeDb(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    dbCache = JSON.parse(raw);
    if (!dbCache.users) dbCache.users = [];
    if (!dbCache.sessions) dbCache.sessions = [];
    if (!dbCache.portfolios) dbCache.portfolios = [];
    createDemoAvatarSvg();
    return dbCache;
  } catch {
    const seeded = createInitialDb();
    writeDb(seeded);
    return seeded;
  }
}

export function writeDb(data) {
  dbCache = data;
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    aiSettings: {
      provider: user.aiSettings?.provider || 'local',
      hasGeminiKey: Boolean(user.aiSettings?.geminiApiKey || process.env.GEMINI_API_KEY)
    }
  };
}

export function ensureUniqueSlug(db, desiredSlug, excludePortfolioId = null) {
  const base = slugify(desiredSlug);
  const taken = new Set(
    db.portfolios
      .filter((p) => p.id !== excludePortfolioId)
      .map((p) => p.slug)
  );
  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}
