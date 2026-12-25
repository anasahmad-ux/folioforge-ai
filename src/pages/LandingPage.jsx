import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ImagePlus,
  Globe,
  Download,
  ShieldCheck,
  Palette,
  Layers,
  ExternalLink,
  Check
} from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { useAuth } from '../components/AuthContext.jsx';

const TEMPLATES = [
  { id: 'editorial', label: 'Editorial Serif', desc: 'Magazine elegance with serif typography' },
  { id: 'bento', label: 'Bento Grid', desc: 'Crisp SaaS cards and balanced hierarchy' },
  { id: 'terminal', label: 'Obsidian Dev', desc: 'Dark engineering theme with subtle grid' },
  { id: 'studio', label: 'Bold Studio', desc: 'High-contrast layout for creative leaders' }
];

export default function LandingPage() {
  const { user } = useAuth();
  const [activeTemplate, setActiveTemplate] = useState('editorial');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="hover:opacity-90">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#preview" className="hover:text-slate-900">Templates</a>
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#how" className="hover:text-slate-900">How it works</a>
            <a
              href="/portfolio/maya-lin"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-indigo-600"
            >
              Live Demo <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to="/dashboard" className="btn-primary py-2">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">
                  Log in
                </Link>
                <Link to="/signup" className="btn-accent py-2">
                  Start Free <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-40" />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-indigo-200/35 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/90 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            100% Free Forever · Built-in Local AI + Optional Gemini Key
          </div>

          <h1 className="mx-auto max-w-4xl font-serif text-5xl tracking-tight text-slate-900 sm:text-7xl sm:leading-[1.03]">
            One photo &amp; your story into a <span className="italic text-indigo-600">studio-grade</span> portfolio.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Drop a single portrait, enter your role and notes, and let FolioForge AI craft crisp copy,
            extract a matching color palette, and publish a live portfolio website right on your localhost — completely free.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link to={user ? '/dashboard' : '/signup'} className="btn-primary px-6 py-3 text-base">
              Build My Portfolio Free <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="/portfolio/maya-lin"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary px-6 py-3 text-base"
            >
              View Hosted Example <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> No credit card</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> Zero mandatory API keys</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> Instant localhost URL</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> Single-file HTML export</span>
          </div>
        </div>
      </section>

      {/* Interactive Template Preview */}
      <section id="preview" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Live Preview</p>
            <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900">
              Four distinct templates, zero coding
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTemplate(t.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  activeTemplate === t.id
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100/80 px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-mono text-[11px] text-slate-500">
              http://localhost:4173/portfolio/maya-lin
            </div>
            <a
              href={`/api/showcase/${activeTemplate}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Open <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <iframe
            key={activeTemplate}
            src={`/api/showcase/${activeTemplate}`}
            title="Live template preview"
            className="h-[520px] w-full bg-white"
          />
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Everything Included Free</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Built like a paid SaaS, priced at $0.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Sparkles,
                title: 'Dual Free AI Engine',
                desc: 'Generate hero headlines, polished bios, skill stacks, and impact bullets offline with our built-in AI — or optionally plug in your free Gemini API key.'
              },
              {
                icon: ImagePlus,
                title: 'Single-Photo Magic',
                desc: 'Upload one portrait photo. Choose arch, circle, rounded, or editorial framing while FolioForge extracts a harmonious accent palette automatically.'
              },
              {
                icon: Globe,
                title: 'Hosted on Localhost',
                desc: 'Every portfolio publishes immediately to a clean, standalone localhost URL with zero builder chrome and built-in view tracking.'
              },
              {
                icon: Palette,
                title: 'Full Theme Control',
                desc: 'Switch templates, dark/light modes, font pairings, accent colors, and section visibility in real time inside the split-screen studio.'
              },
              {
                icon: Download,
                title: 'Portable HTML Export',
                desc: 'Download a single self-contained .html file with your photo embedded — ready to print to PDF or host anywhere free (GitHub Pages, Netlify, Vercel).'
              },
              {
                icon: ShieldCheck,
                title: 'Private Local Auth',
                desc: 'Your account, salted password hash, sessions, photos, and portfolios stay safely on your own machine with zero tracking or lock-in.'
              }
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition hover:border-indigo-200 hover:bg-white hover:shadow-soft"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-10 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Three Quick Steps</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            From rough notes to live website in minutes
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              icon: Layers,
              title: 'Create your free account',
              desc: 'Sign up locally in seconds or jump right in using the demo workspace.'
            },
            {
              step: '02',
              icon: ImagePlus,
              title: 'Upload photo & run AI',
              desc: 'Add one portrait photo plus your role, notes, experience, and projects. Click AI Generate to polish every section.'
            },
            {
              step: '03',
              icon: Globe,
              title: 'Go live on localhost',
              desc: 'Pick your favorite template, copy your localhost URL, open the finished site, or export a single standalone HTML file.'
            }
          ].map((s) => (
            <div key={s.step} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-indigo-600">STEP {s.step}</span>
                <s.icon className="h-4 w-4 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-3xl bg-slate-900 px-6 py-12 text-center text-white shadow-elevated sm:px-12">
          <h2 className="font-serif text-4xl sm:text-5xl">Ready to ship your portfolio today?</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
            Totally free, runs directly on your machine, and produces portfolios recruiters actually remember.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to={user ? '/dashboard' : '/signup'} className="btn-accent px-6 py-3 text-base">
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-base font-semibold text-white transition hover:bg-white/20"
            >
              Log In
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <Logo size="sm" />
          <p>FolioForge AI — 100% Free Local AI Portfolio Generator SaaS.</p>
        </div>
      </footer>
    </div>
  );
}
