# FolioForge AI

A **100% free**, AI-integrated web SaaS application that turns your information and a single uploaded photo into a studio-grade portfolio website hosted directly on your **localhost** — with built-in authentication, live split-screen editing, 4 templates, and single-file HTML export.

## Features

- **100% Free Dual AI Engine**:
  - **Built-in Free Local AI (Default)**: Zero API keys, zero rate limits, works completely offline to generate hero headlines, subheadlines, bios, metrics, polished experience bullets, project summaries, and role-based skills.
  - **Optional Free Gemini API Key**: Connect a free key from [Google AI Studio](https://aistudio.google.com/apikey) inside **Settings** to power generation with `gemini-helium` via `@google/genai` (automatically falls back to Local AI if offline).
- **Single-Photo Upload & Auto Palette**: Upload one portrait photo (PNG, JPG, WebP), pick your frame (`Arch`, `Circle`, `Rounded`, `Editorial`), and FolioForge extracts a harmonious dominant accent color automatically.
- **Full SaaS Auth**: Sign Up, Log In, Log Out, password strength indicator, `scrypt` salted password hashing, and opaque HttpOnly session cookies stored locally.
- **Live Localhost Hosting**: Every portfolio publishes immediately to `http://localhost:4173/portfolio/<slug>` with zero builder chrome, view counter, and print-to-PDF support.
- **4 Distinct Templates**: Editorial Serif, Bento Grid, Obsidian Dev, and Bold Studio — with Light/Dark mode, font pairings, custom accent colors, and section toggles.
- **Standalone HTML Export**: Download a single self-contained `.html` file with your photo inlined as a base64 data URI, ready to host anywhere for free (GitHub Pages, Netlify, Vercel).

## Getting Started

```powershell
# Install dependencies (if not already installed)
npm.cmd install

# Build the frontend and start the server on http://localhost:4173
npm.cmd run build
npm.cmd start
```

### Demo Account

Click **"Try Demo Account (Maya Lin)"** on the Login page, or sign in with:
- **Email**: `demo@folioforge.local`
- **Password**: `DemoPass123!`

### Development Mode

Run the Express API (`localhost:4173`) and Vite dev server (`localhost:5173`) in separate terminals:

```powershell
# Terminal 1
npm.cmd run server

# Terminal 2
npm.cmd run dev
```

## Project Structure

- `server/index.js` — Express API, photo uploads, live `/portfolio/:slug` hosting, HTML export, and SPA static serving
- `server/db.js` — Atomic local JSON database (`data/db.json`) & demo seeding
- `server/auth.js` — Salted `scrypt` hashing & HttpOnly cookie session middleware
- `server/aiEngine.js` — Free Local AI copywriter + optional `@google/genai` (`gemini-helium`) integration
- `server/portfolioRenderer.js` — Single-source-of-truth HTML/CSS generator powering preview, localhost site, and export
- `src/pages/` — Landing page, Login/Sign Up, Dashboard, AI Portfolio Studio, and Settings
- `uploads/` — Stored user portrait photos
