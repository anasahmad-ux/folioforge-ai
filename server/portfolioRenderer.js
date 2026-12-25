import fs from 'node:fs';
import path from 'node:path';
import { UPLOADS_DIR } from './db.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('mailto:') || raw.startsWith('/')) {
    return escapeHtml(raw);
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(raw)) {
    return escapeHtml(`https://${raw}`);
  }
  return '';
}

function safePhotoSrc(url, inlinePhotos = false) {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('data:image/')) return raw;
  if (inlinePhotos && raw.startsWith('/uploads/')) {
    const filename = path.basename(raw);
    const full = path.join(UPLOADS_DIR, filename);
    if (fs.existsSync(full)) {
      const ext = path.extname(filename).toLowerCase();
      const mimeMap = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml'
      };
      const mime = mimeMap[ext] || 'image/png';
      const data = fs.readFileSync(full).toString('base64');
      return `data:${mime};base64,${data}`;
    }
  }
  if (raw.startsWith('/uploads/') || raw.startsWith('http://') || raw.startsWith('https://')) {
    return escapeHtml(raw);
  }
  return '';
}

function hexToRgb(hex) {
  const clean = String(hex || '#4F46E5').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 79, g: 70, b: 229 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function sanitizeHex(hex) {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(hex || '')) ? hex : '#4F46E5';
}

function getFontConfig(pairing) {
  switch (pairing) {
    case 'modern':
      return {
        display: `'Plus Jakarta Sans', 'Inter', system-ui, sans-serif`,
        body: `'Inter', system-ui, sans-serif`,
        mono: `'JetBrains Mono', ui-monospace, monospace`
      };
    case 'tech':
      return {
        display: `'Space Grotesk', 'Inter', system-ui, sans-serif`,
        body: `'Inter', system-ui, sans-serif`,
        mono: `'JetBrains Mono', ui-monospace, monospace`
      };
    case 'editorial':
    default:
      return {
        display: `'Instrument Serif', Georgia, serif`,
        body: `'Inter', system-ui, sans-serif`,
        mono: `'JetBrains Mono', ui-monospace, monospace`
      };
  }
}

function getPhotoShapeCss(shape) {
  switch (shape) {
    case 'circle':
      return 'border-radius: 9999px; aspect-ratio: 1 / 1;';
    case 'rounded':
      return 'border-radius: 24px; aspect-ratio: 4 / 5;';
    case 'square':
      return 'border-radius: 6px; aspect-ratio: 4 / 5;';
    case 'arch':
    default:
      return 'border-radius: 220px 220px 20px 20px; aspect-ratio: 4 / 5;';
  }
}

function getInitials(name = 'PF') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'PF'
  );
}

export function renderPortfolioHtml(portfolio, options = {}) {
  const inlinePhotos = Boolean(options.inlinePhotos);
  const profile = portfolio.profile || {};
  const ai = portfolio.ai || {};
  const design = portfolio.design || {};
  const sections = {
    stats: true,
    about: true,
    experience: true,
    projects: true,
    skills: true,
    education: true,
    contact: true,
    ...(design.sections || {})
  };

  const template = ['editorial', 'bento', 'terminal', 'studio'].includes(design.template)
    ? design.template
    : 'editorial';
  const colorMode = template === 'terminal' ? (design.colorMode === 'light' ? 'light' : 'dark') : design.colorMode === 'dark' ? 'dark' : 'light';
  const isDark = colorMode === 'dark';

  const accent = sanitizeHex(design.accentColor || profile.extractedColor || '#4F46E5');
  const { r, g, b } = hexToRgb(accent);
  const accentSoft = isDark ? `rgba(${r}, ${g}, ${b}, 0.16)` : `rgba(${r}, ${g}, ${b}, 0.10)`;
  const accentBorder = isDark ? `rgba(${r}, ${g}, ${b}, 0.36)` : `rgba(${r}, ${g}, ${b}, 0.24)`;

  const fonts = getFontConfig(design.fontPairing || (template === 'terminal' ? 'tech' : template === 'bento' ? 'modern' : 'editorial'));
  const photoShapeCss = getPhotoShapeCss(profile.photoShape || 'arch');
  const photoSrc = safePhotoSrc(profile.photoUrl, inlinePhotos);

  const name = profile.name?.trim() || 'Your Name';
  const role = profile.role?.trim() || 'Product Builder & Specialist';
  const location = profile.location?.trim() || '';
  const email = profile.email?.trim() || '';
  const phone = profile.phone?.trim() || '';
  const availability = profile.availability?.trim() || '';
  const heroHeadline = ai.heroHeadline?.trim() || `Building thoughtful digital work with clarity and precision.`;
  const heroSubheadline =
    ai.heroSubheadline?.trim() ||
    profile.rawNotes?.trim() ||
    `${role}${location ? ` based in ${location}` : ''} focused on high-craft execution and lasting impact.`;
  const bioParagraphs = (ai.bio?.trim() || profile.rawNotes?.trim() || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const highlights = Array.isArray(ai.highlights) && ai.highlights.length ? ai.highlights.slice(0, 4) : [];
  const experience = Array.isArray(portfolio.experience) ? portfolio.experience : [];
  const education = Array.isArray(portfolio.education) ? portfolio.education : [];
  const projects = Array.isArray(portfolio.projects) ? portfolio.projects : [];
  const skills = portfolio.skills || { core: [], tools: [], soft: [] };
  const allSkillsCount = (skills.core?.length || 0) + (skills.tools?.length || 0) + (skills.soft?.length || 0);

  const socials = [
    { label: 'GitHub', url: safeUrl(profile.socials?.github) },
    { label: 'LinkedIn', url: safeUrl(profile.socials?.linkedin) },
    { label: 'X / Twitter', url: safeUrl(profile.socials?.twitter) },
    { label: 'Dribbble', url: safeUrl(profile.socials?.dribbble) },
    { label: 'Website', url: safeUrl(profile.socials?.website) }
  ].filter((s) => Boolean(s.url));

  const themeVars = (() => {
    if (template === 'terminal') {
      return isDark
        ? `--bg:#0A0D12;--bg-elev:#11161F;--bg-soft:#161D29;--ink:#F1F5F9;--muted:#94A3B8;--line:rgba(148,163,184,0.16);`
        : `--bg:#F5F7FA;--bg-elev:#FFFFFF;--bg-soft:#EDF1F7;--ink:#0F172A;--muted:#475569;--line:rgba(15,23,42,0.12);`;
    }
    if (template === 'editorial') {
      return isDark
        ? `--bg:#111110;--bg-elev:#191917;--bg-soft:#22221F;--ink:#F5F3EE;--muted:#A8A29E;--line:rgba(245,243,238,0.13);`
        : `--bg:#FAF8F5;--bg-elev:#FFFFFF;--bg-soft:#F2EFE9;--ink:#18181B;--muted:#57534E;--line:rgba(24,24,27,0.11);`;
    }
    if (template === 'studio') {
      return isDark
        ? `--bg:#09090B;--bg-elev:#131317;--bg-soft:#1C1C22;--ink:#FAFAFA;--muted:#A1A1AA;--line:rgba(250,250,250,0.14);`
        : `--bg:#FFFFFF;--bg-elev:#F7F7F8;--bg-soft:#EFEFF2;--ink:#0A0A0A;--muted:#52525B;--line:rgba(10,10,10,0.11);`;
    }
    return isDark
      ? `--bg:#0B1120;--bg-elev:#111827;--bg-soft:#1E293B;--ink:#F8FAFC;--muted:#94A3B8;--line:rgba(148,163,184,0.16);`
      : `--bg:#F6F8FB;--bg-elev:#FFFFFF;--bg-soft:#EEF2F6;--ink:#0F172A;--muted:#475569;--line:rgba(15,23,42,0.10);`;
  })();

  const portraitBlock = photoSrc
    ? `<div class="portrait-wrap"><img src="${photoSrc}" alt="${escapeHtml(name)}" class="portrait-img" /></div>`
    : `<div class="portrait-wrap portrait-fallback"><span>${escapeHtml(getInitials(name))}</span></div>`;

  const navItems = [
    sections.about && bioParagraphs.length ? { href: '#about', label: 'About' } : null,
    sections.experience && experience.length ? { href: '#experience', label: 'Experience' } : null,
    sections.projects && projects.length ? { href: '#projects', label: 'Work' } : null,
    sections.skills && allSkillsCount ? { href: '#skills', label: 'Skills' } : null,
    sections.contact ? { href: '#contact', label: 'Contact' } : null
  ].filter(Boolean);

  const statsHtml =
    sections.stats && highlights.length
      ? `<section class="stats-section reveal">
          <div class="container">
            <div class="stats-grid">
              ${highlights
                .map(
                  (h) => `<div class="stat-card">
                    <div class="stat-value">${escapeHtml(h.value)}</div>
                    <div class="stat-label">${escapeHtml(h.label)}</div>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        </section>`
      : '';

  const aboutHtml =
    sections.about && bioParagraphs.length
      ? `<section id="about" class="section reveal">
          <div class="container split-section">
            <div class="section-meta">
              <span class="eyebrow">01 / About</span>
              <h2 class="section-title">Background &amp; Approach</h2>
              ${ai.recruiterPitch ? `<p class="pitch-note">${escapeHtml(ai.recruiterPitch)}</p>` : ''}
            </div>
            <div class="about-body">
              ${bioParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
              ${
                socials.length
                  ? `<div class="social-row">${socials
                      .map((s) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer" class="chip-link">${escapeHtml(s.label)} ↗</a>`)
                      .join('')}</div>`
                  : ''
              }
            </div>
          </div>
        </section>`
      : '';

  const experienceHtml =
    sections.experience && experience.length
      ? `<section id="experience" class="section reveal">
          <div class="container">
            <div class="section-header">
              <span class="eyebrow">02 / Experience</span>
              <h2 class="section-title">Selected Roles</h2>
            </div>
            <div class="timeline">
              ${experience
                .map(
                  (exp) => `<article class="exp-card">
                    <div class="exp-top">
                      <div>
                        <h3 class="exp-role">${escapeHtml(exp.role || 'Role')}</h3>
                        <div class="exp-company">${escapeHtml(exp.company || '')}${exp.location ? ` · ${escapeHtml(exp.location)}` : ''}</div>
                      </div>
                      <span class="exp-period">${escapeHtml(exp.period || '')}</span>
                    </div>
                    ${
                      Array.isArray(exp.bullets) && exp.bullets.length
                        ? `<ul class="exp-bullets">${exp.bullets
                            .filter((b) => String(b).trim())
                            .map((b) => `<li>${escapeHtml(b)}</li>`)
                            .join('')}</ul>`
                        : ''
                    }
                  </article>`
                )
                .join('')}
            </div>
          </div>
        </section>`
      : '';

  const projectsHtml =
    sections.projects && projects.length
      ? `<section id="projects" class="section reveal">
          <div class="container">
            <div class="section-header">
              <span class="eyebrow">03 / Featured Work</span>
              <h2 class="section-title">Projects &amp; Case Studies</h2>
            </div>
            <div class="projects-grid">
              ${projects
                .map((proj, idx) => {
                  const live = safeUrl(proj.liveUrl);
                  const repo = safeUrl(proj.repoUrl);
                  const tech = Array.isArray(proj.tech) ? proj.tech.filter(Boolean) : [];
                  return `<article class="project-card ${idx === 0 && template === 'bento' ? 'project-featured' : ''}">
                    <div class="project-head">
                      <span class="project-cat">${escapeHtml(proj.category || 'Project')}</span>
                      ${proj.metric ? `<span class="project-metric">${escapeHtml(proj.metric)}</span>` : ''}
                    </div>
                    <h3 class="project-title">${escapeHtml(proj.title || 'Untitled Project')}</h3>
                    ${proj.tagline ? `<p class="project-tagline">${escapeHtml(proj.tagline)}</p>` : ''}
                    ${proj.description ? `<p class="project-desc">${escapeHtml(proj.description)}</p>` : ''}
                    ${tech.length ? `<div class="tag-row">${tech.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                    ${
                      live || repo
                        ? `<div class="project-links">
                            ${live ? `<a href="${live}" target="_blank" rel="noopener noreferrer" class="proj-link primary">Live Demo ↗</a>` : ''}
                            ${repo ? `<a href="${repo}" target="_blank" rel="noopener noreferrer" class="proj-link">Source Code ↗</a>` : ''}
                          </div>`
                        : ''
                    }
                  </article>`;
                })
                .join('')}
            </div>
          </div>
        </section>`
      : '';

  const skillGroups = [
    { title: 'Core Capabilities', items: skills.core || [] },
    { title: 'Tools & Stack', items: skills.tools || [] },
    { title: 'Leadership & Craft', items: skills.soft || [] }
  ].filter((g) => g.items.length > 0);

  const skillsHtml =
    sections.skills && skillGroups.length
      ? `<section id="skills" class="section reveal">
          <div class="container">
            <div class="section-header">
              <span class="eyebrow">04 / Expertise</span>
              <h2 class="section-title">Skills &amp; Toolkit</h2>
            </div>
            <div class="skills-grid">
              ${skillGroups
                .map(
                  (grp) => `<div class="skill-card">
                    <h3 class="skill-group-title">${escapeHtml(grp.title)}</h3>
                    <div class="tag-row">
                      ${grp.items.map((item) => `<span class="tag skill-tag">${escapeHtml(item)}</span>`).join('')}
                    </div>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        </section>`
      : '';

  const educationHtml =
    sections.education && education.length
      ? `<section id="education" class="section reveal">
          <div class="container">
            <div class="section-header">
              <span class="eyebrow">05 / Education</span>
              <h2 class="section-title">Academic Foundation</h2>
            </div>
            <div class="edu-grid">
              ${education
                .map(
                  (ed) => `<div class="edu-card">
                    <div class="exp-period">${escapeHtml(ed.period || '')}</div>
                    <h3 class="exp-role">${escapeHtml(ed.degree || '')}</h3>
                    <div class="exp-company">${escapeHtml(ed.school || '')}</div>
                    ${ed.note ? `<p class="edu-note">${escapeHtml(ed.note)}</p>` : ''}
                  </div>`
                )
                .join('')}
            </div>
          </div>
        </section>`
      : '';

  const contactHtml = sections.contact
    ? `<section id="contact" class="section contact-section reveal">
        <div class="container">
          <div class="contact-box">
            <span class="eyebrow">Let’s Connect</span>
            <h2 class="contact-title">Have an ambitious project or role in mind?</h2>
            <p class="contact-sub">${escapeHtml(
              availability ? `Currently ${availability.toLowerCase()}. Reach out directly and I’ll respond promptly.` : 'Always happy to connect about interesting work, collaborations, and leadership opportunities.'
            )}</p>
            <div class="contact-actions">
              ${email ? `<a href="mailto:${escapeHtml(email)}" class="btn btn-primary">Send an Email ↗</a>` : ''}
              ${email ? `<button type="button" class="btn btn-secondary" onclick="copyEmail('${escapeHtml(email)}')">Copy Email</button>` : ''}
              ${phone ? `<a href="tel:${escapeHtml(phone.replace(/[^\d+]/g, ''))}" class="btn btn-secondary">${escapeHtml(phone)}</a>` : ''}
            </div>
            ${
              socials.length
                ? `<div class="social-row center">${socials
                    .map((s) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer" class="chip-link">${escapeHtml(s.label)} ↗</a>`)
                    .join('')}</div>`
                : ''
            }
          </div>
        </div>
      </section>`
    : '';

  const templateSpecificCss = (() => {
    if (template === 'terminal') {
      return `
        body::before {
          content: "";
          position: fixed;
          inset: 0;
          background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px);
          background-size: 48px 48px;
          opacity: 0.35;
          pointer-events: none;
          z-index: 0;
        }
        .eyebrow { font-family: var(--font-mono); letter-spacing: 0.08em; }
        .hero-headline { font-family: var(--font-display); font-weight: 700; letter-spacing: -0.03em; font-size: clamp(2.4rem, 5vw, 4.3rem); line-height: 1.04; }
        .stat-card, .exp-card, .project-card, .skill-card, .edu-card, .contact-box { border-radius: 12px; backdrop-filter: blur(8px); }
        .portrait-wrap { border: 1px solid var(--accent-border); box-shadow: 0 0 0 8px var(--accent-soft); }
      `;
    }
    if (template === 'bento') {
      return `
        .hero-headline { font-family: var(--font-display); font-weight: 800; letter-spacing: -0.035em; font-size: clamp(2.4rem, 5vw, 4.1rem); line-height: 1.05; }
        .hero-grid { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 28px; padding: clamp(24px, 4vw, 48px); box-shadow: 0 20px 60px -30px rgba(15,23,42,0.16); }
        .stat-card, .exp-card, .project-card, .skill-card, .edu-card { border-radius: 22px; box-shadow: 0 4px 20px -10px rgba(15,23,42,0.08); }
        .project-featured { grid-column: span 2; background: linear-gradient(135deg, var(--accent-soft), var(--bg-elev) 60%); border-color: var(--accent-border); }
        @media (max-width: 820px) { .project-featured { grid-column: span 1; } }
      `;
    }
    if (template === 'studio') {
      return `
        .hero-headline { font-family: var(--font-display); font-weight: 700; letter-spacing: -0.04em; font-size: clamp(2.8rem, 6.2vw, 5.2rem); line-height: 0.98; }
        .hero-accent-bar { display: block; width: 72px; height: 6px; background: var(--accent); border-radius: 999px; margin-bottom: 22px; }
        .contact-box { background: var(--ink); color: var(--bg); border: none; }
        .contact-box .eyebrow, .contact-box .contact-sub { color: var(--bg); opacity: 0.78; }
        .contact-box .btn-secondary { background: rgba(255,255,255,0.12); color: var(--bg); border-color: rgba(255,255,255,0.22); }
        .contact-box .chip-link { color: var(--bg); border-color: rgba(255,255,255,0.22); }
        .project-card, .exp-card, .stat-card, .skill-card, .edu-card { border-radius: 10px; }
      `;
    }
    return `
      .hero-headline { font-family: var(--font-display); font-weight: 400; letter-spacing: -0.02em; font-size: clamp(2.8rem, 5.8vw, 4.9rem); line-height: 1.02; }
      .section-title { font-family: var(--font-display); font-weight: 400; font-size: clamp(2rem, 3.6vw, 2.9rem); letter-spacing: -0.015em; }
      .exp-card, .project-card, .skill-card, .edu-card { border-radius: 16px; }
      .portrait-wrap { box-shadow: 0 24px 60px -24px rgba(24,24,27,0.28); }
    `;
  })();

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(name)} — ${escapeHtml(role)}</title>
  <meta name="description" content="${escapeHtml(heroSubheadline)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      ${themeVars}
      --accent: ${accent};
      --accent-soft: ${accentSoft};
      --accent-border: ${accentBorder};
      --font-display: ${fonts.display};
      --font-body: ${fonts.body};
      --font-mono: ${fonts.mono};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-body);
      line-height: 1.65;
      -webkit-font-smoothing: antialiased;
      position: relative;
      overflow-x: hidden;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: 100%; max-width: 1120px; margin: 0 auto; padding: 0 24px; position: relative; z-index: 1; }
    .site-header {
      position: sticky;
      top: 0;
      z-index: 40;
      backdrop-filter: blur(14px);
      background: color-mix(in srgb, var(--bg) 82%, transparent);
      border-bottom: 1px solid var(--line);
    }
    .nav-inner { display: flex; align-items: center; justify-content: space-between; height: 70px; gap: 20px; }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 0.98rem; letter-spacing: -0.02em; }
    .brand-dot { width: 10px; height: 10px; border-radius: 999px; background: var(--accent); display: inline-block; }
    .nav-links { display: flex; align-items: center; gap: 24px; font-size: 0.9rem; color: var(--muted); font-weight: 500; }
    .nav-links a:hover { color: var(--ink); }
    .nav-cta { padding: 9px 16px; border-radius: 999px; background: var(--accent); color: #fff !important; font-size: 0.85rem; font-weight: 600; transition: transform .18s ease, opacity .18s ease; }
    .nav-cta:hover { opacity: 0.92; transform: translateY(-1px); }

    .hero { padding: clamp(44px, 7vw, 88px) 0 clamp(32px, 5vw, 56px); position: relative; z-index: 1; }
    .hero-grid { display: grid; grid-template-columns: 1.25fr 0.85fr; gap: clamp(28px, 5vw, 64px); align-items: center; }
    .availability-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      background: var(--accent-soft);
      border: 1px solid var(--accent-border);
      color: var(--accent);
      font-size: 0.8rem;
      font-weight: 600;
      margin-bottom: 20px;
    }
    .pulse-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); box-shadow: 0 0 0 4px var(--accent-soft); }
    .hero-sub { margin-top: 22px; font-size: clamp(1.02rem, 1.5vw, 1.18rem); color: var(--muted); max-width: 56ch; line-height: 1.65; }
    .hero-meta { margin-top: 18px; display: flex; flex-wrap: wrap; gap: 16px; font-size: 0.9rem; color: var(--muted); }
    .hero-actions { margin-top: 28px; display: flex; flex-wrap: wrap; gap: 12px; }

    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 22px; border-radius: 999px; font-weight: 600; font-size: 0.92rem; cursor: pointer; border: 1px solid transparent; transition: all 0.2s ease; font-family: inherit; }
    .btn-primary { background: var(--accent); color: #fff; box-shadow: 0 10px 26px -12px var(--accent); }
    .btn-primary:hover { transform: translateY(-1px); filter: brightness(1.05); }
    .btn-secondary { background: var(--bg-elev); color: var(--ink); border-color: var(--line); }
    .btn-secondary:hover { border-color: var(--accent-border); background: var(--bg-soft); }

    .portrait-wrap { width: 100%; max-width: 390px; margin-left: auto; overflow: hidden; background: var(--bg-soft); border: 1px solid var(--line); ${photoShapeCss} }
    .portrait-img { width: 100%; height: 100%; object-fit: cover; object-position: center top; display: block; }
    .portrait-fallback { display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, var(--accent), #0F172A); color: #fff; font-family: var(--font-display); font-size: 4.5rem; font-weight: 700; letter-spacing: 0.04em; }

    .stats-section { padding: 12px 0 36px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; }
    .stat-card { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 16px; padding: 22px 24px; }
    .stat-value { font-family: var(--font-display); font-size: clamp(1.9rem, 3vw, 2.5rem); font-weight: 700; color: var(--ink); line-height: 1.08; }
    .stat-label { font-size: 0.85rem; color: var(--muted); margin-top: 6px; font-weight: 500; }

    .section { padding: clamp(44px, 6vw, 76px) 0; border-top: 1px solid var(--line); }
    .section-header { margin-bottom: 32px; }
    .eyebrow { display: inline-block; font-size: 0.78rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; color: var(--accent); margin-bottom: 10px; }
    .section-title { font-family: var(--font-display); font-size: clamp(1.85rem, 3vw, 2.5rem); font-weight: 700; letter-spacing: -0.025em; line-height: 1.12; }

    .split-section { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: clamp(24px, 5vw, 56px); align-items: start; }
    .pitch-note { margin-top: 14px; font-size: 0.92rem; color: var(--muted); border-left: 2px solid var(--accent); padding-left: 14px; }
    .about-body p { font-size: 1.04rem; color: var(--muted); margin-bottom: 16px; }
    .social-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
    .social-row.center { justify-content: center; }
    .chip-link { padding: 7px 14px; border-radius: 999px; border: 1px solid var(--line); background: var(--bg-elev); font-size: 0.84rem; font-weight: 500; transition: all .18s ease; }
    .chip-link:hover { border-color: var(--accent-border); color: var(--accent); transform: translateY(-1px); }

    .timeline { display: grid; gap: 18px; }
    .exp-card { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 18px; padding: clamp(20px, 3vw, 28px); transition: border-color .2s ease; }
    .exp-card:hover { border-color: var(--accent-border); }
    .exp-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 12px; }
    .exp-role { font-size: 1.18rem; font-weight: 700; letter-spacing: -0.015em; }
    .exp-company { font-size: 0.92rem; color: var(--muted); margin-top: 2px; }
    .exp-period { font-family: var(--font-mono); font-size: 0.8rem; color: var(--accent); background: var(--accent-soft); padding: 5px 11px; border-radius: 999px; font-weight: 500; }
    .exp-bullets { padding-left: 18px; display: grid; gap: 8px; color: var(--muted); font-size: 0.95rem; }

    .projects-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
    .project-card { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 18px; padding: 26px; display: flex; flex-direction: column; gap: 12px; transition: transform .2s ease, border-color .2s ease; }
    .project-card:hover { transform: translateY(-3px); border-color: var(--accent-border); }
    .project-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .project-cat { font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; color: var(--muted); }
    .project-metric { font-size: 0.78rem; font-weight: 600; color: var(--accent); background: var(--accent-soft); padding: 4px 10px; border-radius: 999px; }
    .project-title { font-size: 1.32rem; font-weight: 700; letter-spacing: -0.02em; }
    .project-tagline { font-size: 0.96rem; font-weight: 500; color: var(--ink); opacity: 0.9; }
    .project-desc { font-size: 0.92rem; color: var(--muted); }
    .tag-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
    .tag { font-size: 0.78rem; padding: 5px 11px; border-radius: 999px; background: var(--bg-soft); border: 1px solid var(--line); color: var(--ink); font-weight: 500; }
    .project-links { display: flex; gap: 14px; margin-top: auto; padding-top: 8px; }
    .proj-link { font-size: 0.86rem; font-weight: 600; color: var(--muted); }
    .proj-link.primary { color: var(--accent); }
    .proj-link:hover { text-decoration: underline; }

    .skills-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; }
    .skill-card { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 18px; padding: 24px; }
    .skill-group-title { font-size: 1rem; font-weight: 700; margin-bottom: 14px; }
    .edu-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
    .edu-card { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 18px; padding: 24px; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
    .edu-note { font-size: 0.9rem; color: var(--muted); }

    .contact-section { border-top: none; padding-top: 24px; }
    .contact-box { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 26px; padding: clamp(32px, 6vw, 64px); text-align: center; }
    .contact-title { font-family: var(--font-display); font-size: clamp(2rem, 4vw, 3.2rem); letter-spacing: -0.025em; line-height: 1.08; max-width: 18ch; margin: 0 auto; }
    .contact-sub { color: var(--muted); max-width: 52ch; margin: 16px auto 0; font-size: 1.02rem; }
    .contact-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 28px; }

    .site-footer { border-top: 1px solid var(--line); padding: 28px 0 40px; font-size: 0.85rem; color: var(--muted); }
    .footer-inner { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }

    .toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%) translateY(20px);
      background: var(--ink);
      color: var(--bg);
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 0.86rem;
      font-weight: 600;
      opacity: 0;
      pointer-events: none;
      transition: all .22s ease;
      z-index: 80;
    }
    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

    ${templateSpecificCss}

    @media (max-width: 860px) {
      .hero-grid, .split-section { grid-template-columns: 1fr; }
      .portrait-wrap { margin: 8px auto 0; max-width: 300px; }
      .projects-grid { grid-template-columns: 1fr; }
      .nav-links { display: none; }
    }
    @media print {
      .site-header, .hero-actions, .contact-actions, .toast { display: none !important; }
      body { background: #fff !important; color: #000 !important; }
      .section { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <header class="site-header">
    <div class="container nav-inner">
      <a href="#top" class="brand"><span class="brand-dot"></span><span>${escapeHtml(name)}</span></a>
      <nav class="nav-links">
        ${navItems.map((item) => `<a href="${item.href}">${escapeHtml(item.label)}</a>`).join('')}
        ${email ? `<a href="mailto:${escapeHtml(email)}" class="nav-cta">Get in touch</a>` : ''}
      </nav>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <div class="container">
        <div class="hero-grid">
          <div>
            ${availability ? `<div class="availability-pill"><span class="pulse-dot"></span>${escapeHtml(availability)}</div>` : ''}
            ${template === 'studio' ? '<span class="hero-accent-bar"></span>' : ''}
            <h1 class="hero-headline">${escapeHtml(heroHeadline)}</h1>
            <p class="hero-sub">${escapeHtml(heroSubheadline)}</p>
            <div class="hero-meta">
              <span><strong>${escapeHtml(name)}</strong> · ${escapeHtml(role)}</span>
              ${location ? `<span>📍 ${escapeHtml(location)}</span>` : ''}
            </div>
            <div class="hero-actions">
              ${sections.projects && projects.length ? `<a href="#projects" class="btn btn-primary">Explore Selected Work ↓</a>` : ''}
              ${email ? `<a href="mailto:${escapeHtml(email)}" class="btn btn-secondary">Contact Me</a>` : `<a href="#contact" class="btn btn-secondary">Connect</a>`}
              <button type="button" class="btn btn-secondary" onclick="window.print()">Save PDF</button>
            </div>
          </div>
          <div>${portraitBlock}</div>
        </div>
      </div>
    </section>

    ${statsHtml}
    ${aboutHtml}
    ${experienceHtml}
    ${projectsHtml}
    ${skillsHtml}
    ${educationHtml}
    ${contactHtml}
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© ${new Date().getFullYear()} ${escapeHtml(name)}. All rights reserved.</span>
      <span>Built with FolioForge AI · Free Local Portfolio</span>
    </div>
  </footer>

  <div id="toast" class="toast" role="status" aria-live="polite">Email copied to clipboard</div>

  <script>
    function copyEmail(email) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showToast).catch(function(){ fallbackCopy(email); });
      } else {
        fallbackCopy(email);
      }
    }
    function fallbackCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      showToast();
    }
    function showToast() {
      var el = document.getElementById('toast');
      if (!el) return;
      el.classList.add('show');
      setTimeout(function(){ el.classList.remove('show'); }, 2200);
    }
  </script>
</body>
</html>`;
}
