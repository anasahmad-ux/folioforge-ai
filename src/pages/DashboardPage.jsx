import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Sparkles,
  ExternalLink,
  Copy,
  Edit3,
  Trash2,
  Files,
  Download,
  Settings,
  LogOut,
  Globe,
  Eye,
  ImagePlus,
  X,
  Loader2
} from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { useAuth } from '../components/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { api } from '../lib/api.js';
import { processUploadedPhoto } from '../lib/colorExtract.js';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showQuickModal, setShowQuickModal] = useState(false);

  // Quick AI Create state
  const [qName, setQName] = useState(user?.name || '');
  const [qRole, setQRole] = useState('');
  const [qLocation, setQLocation] = useState('');
  const [qExp, setQExp] = useState('3');
  const [qNotes, setQNotes] = useState('');
  const [qTone, setQTone] = useState('executive');
  const [qPhotoPreview, setQPhotoPreview] = useState('');
  const [qExtractedColor, setQExtractedColor] = useState('#4F46E5');
  const [creating, setCreating] = useState(false);
  const fileRef = useRef(null);

  const loadPortfolios = async () => {
    try {
      const data = await api.listPortfolios();
      setPortfolios(data.portfolios || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortfolios();
  }, []);

  const totalViews = portfolios.reduce((sum, p) => sum + (p.views || 0), 0);

  const handleCopyUrl = (slug) => {
    const url = `${window.location.origin}/portfolio/${slug}`;
    navigator.clipboard?.writeText(url).then(
      () => showToast('Localhost URL copied!'),
      () => showToast(url, 'info')
    );
  };

  const handleDuplicate = async (id) => {
    try {
      await api.duplicatePortfolio(id);
      showToast('Portfolio duplicated.');
      loadPortfolios();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await api.deletePortfolio(id);
      setPortfolios((prev) => prev.filter((p) => p.id !== id));
      showToast('Portfolio deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleQuickPhoto = async (file) => {
    try {
      const { dataUrl, extractedColor } = await processUploadedPhoto(file);
      setQPhotoPreview(dataUrl);
      setQExtractedColor(extractedColor);
      showToast('Photo ready — accent color detected!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleQuickCreate = async (e) => {
    e.preventDefault();
    if (!qName.trim() || !qRole.trim()) {
      showToast('Please enter your name and target role.', 'error');
      return;
    }
    setCreating(true);
    try {
      let photoUrl = '';
      if (qPhotoPreview) {
        const uploaded = await api.uploadPhoto(qPhotoPreview);
        photoUrl = uploaded.photoUrl;
      }

      const aiRes = await api.generateCopy({
        name: qName,
        role: qRole,
        location: qLocation,
        yearsExp: qExp,
        rawNotes: qNotes,
        tone: qTone
      });

      const created = await api.createPortfolio({
        title: `${qName.trim()} — ${qRole.trim()}`,
        slug: qName.trim(),
        profile: {
          name: qName.trim(),
          role: qRole.trim(),
          location: qLocation.trim(),
          email: user?.email || '',
          yearsExp: qExp,
          rawNotes: qNotes.trim(),
          photoUrl,
          photoShape: 'arch',
          extractedColor: qExtractedColor,
          availability: 'Open to opportunities'
        },
        ai: {
          tone: qTone,
          heroHeadline: aiRes.heroHeadline,
          heroSubheadline: aiRes.heroSubheadline,
          bio: aiRes.bio,
          recruiterPitch: aiRes.recruiterPitch,
          highlights: aiRes.highlights,
          lastGeneratedAt: new Date().toISOString(),
          providerUsed: aiRes.providerUsed
        },
        skills: aiRes.suggestedSkills || { core: [], tools: [], soft: [] },
        design: {
          template: aiRes.recommendedTemplate || 'editorial',
          colorMode: aiRes.recommendedTemplate === 'terminal' ? 'dark' : 'light',
          accentColor: qExtractedColor || '#4F46E5',
          fontPairing: aiRes.recommendedTemplate === 'terminal' ? 'tech' : 'editorial'
        }
      });

      showToast(aiRes.note || 'Portfolio generated with AI!');
      setShowQuickModal(false);
      navigate(`/studio/${created.portfolio.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/dashboard">
            <Logo />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {user?.aiSettings?.provider === 'gemini' && user?.aiSettings?.hasGeminiKey
                ? 'Gemini Free Key Active'
                : 'Free Local AI Active'}
            </span>
            <Link to="/settings" className="btn-ghost" title="Settings & AI Provider">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
            </Link>
            <button type="button" onClick={handleLogout} className="btn-ghost" title="Log out">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Greeting Row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Workspace</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
              Hello, {user?.name?.split(' ')[0] || 'Creator'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Generate, customize, and host unlimited portfolios on localhost for free.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={() => setShowQuickModal(true)} className="btn-accent">
              <Sparkles className="h-4 w-4" /> AI Quick Create
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await api.createPortfolio({ title: `${user?.name || 'New'} Portfolio` });
                  navigate(`/studio/${res.portfolio.id}`);
                } catch (err) {
                  showToast(err.message, 'error');
                }
              }}
              className="btn-secondary"
            >
              <Plus className="h-4 w-4" /> Blank Studio
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              Portfolios Created <Globe className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">{portfolios.length}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              Localhost Views <Eye className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">{totalViews}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              Current Plan <Sparkles className="h-4 w-4 text-violet-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">$0</span>
              <span className="text-xs font-semibold text-emerald-600">Free Forever</span>
            </div>
          </div>
        </div>

        {/* Portfolio Grid */}
        <div className="mt-10">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Your Portfolio Websites</h2>

          {loading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              ))}
            </div>
          ) : portfolios.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Create your first portfolio website</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                Upload a single portrait photo and a few lines about what you do. Our free AI handles the rest.
              </p>
              <button type="button" onClick={() => setShowQuickModal(true)} className="btn-accent mt-6">
                <Sparkles className="h-4 w-4" /> Launch AI Quick Create
              </button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {portfolios.map((p) => (
                <article
                  key={p.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-elevated"
                >
                  {/* Visual Preview Header */}
                  <div
                    className="relative flex h-40 items-center gap-4 overflow-hidden border-b border-slate-200 p-5"
                    style={{
                      background:
                        p.design?.template === 'terminal' || p.design?.colorMode === 'dark'
                          ? 'linear-gradient(135deg, #0F172A, #1E293B)'
                          : `linear-gradient(135deg, ${p.design?.accentColor || '#4F46E5'}18, #FFFFFF)`
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 shadow-sm">
                        {p.design?.template || 'editorial'}
                      </span>
                      <h3
                        className={`mt-2 truncate font-serif text-xl ${
                          p.design?.template === 'terminal' || p.design?.colorMode === 'dark'
                            ? 'text-white'
                            : 'text-slate-900'
                        }`}
                      >
                        {p.profile?.name || p.title}
                      </h3>
                      <p
                        className={`truncate text-xs ${
                          p.design?.template === 'terminal' || p.design?.colorMode === 'dark'
                            ? 'text-slate-300'
                            : 'text-slate-600'
                        }`}
                      >
                        {p.profile?.role || 'Add your role in Studio'}
                      </p>
                    </div>
                    {p.profile?.photoUrl ? (
                      <img
                        src={p.profile.photoUrl}
                        alt={p.profile.name || 'Portrait'}
                        className="h-24 w-20 shrink-0 rounded-t-full rounded-b-lg border border-white/60 object-cover object-top shadow-md"
                      />
                    ) : (
                      <div
                        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold text-white shadow-md"
                        style={{ background: p.design?.accentColor || '#4F46E5' }}
                      >
                        {(p.profile?.name || 'P').slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-slate-900">{p.title}</span>
                      <span className="shrink-0 text-xs text-slate-500">{p.views || 0} views</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyUrl(p.slug)}
                      className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left font-mono text-[11px] text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/50"
                      title="Click to copy localhost URL"
                    >
                      <span className="truncate">/portfolio/{p.slug}</span>
                      <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    </button>

                    <div className="mt-4 flex items-center gap-2 pt-1">
                      <Link to={`/studio/${p.id}`} className="btn-primary flex-1 py-2 text-xs">
                        <Edit3 className="h-3.5 w-3.5" /> Edit in Studio
                      </Link>
                      <a
                        href={`/portfolio/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary px-3 py-2 text-xs"
                        title="Open hosted localhost website"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <a
                        href={`/api/portfolios/${p.id}/export`}
                        className="inline-flex items-center gap-1 font-medium hover:text-indigo-600"
                      >
                        <Download className="h-3.5 w-3.5" /> Export HTML
                      </a>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleDuplicate(p.id)}
                          className="inline-flex items-center gap-1 hover:text-slate-900"
                          title="Duplicate"
                        >
                          <Files className="h-3.5 w-3.5" /> Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id, p.title)}
                          className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* AI Quick Create Modal */}
      {showQuickModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated sm:p-8 studio-scroll">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  <Sparkles className="h-3 w-3" /> Free AI Generator
                </span>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                  Build your portfolio in seconds
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Add one portrait photo and quick info — we’ll generate tailored copy and host it on localhost.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleQuickCreate} className="space-y-4">
              {/* Single photo upload */}
              <div className="flex items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                {qPhotoPreview ? (
                  <img
                    src={qPhotoPreview}
                    alt="Uploaded preview"
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover object-top ring-2 ring-white shadow"
                  />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-400 ring-1 ring-slate-200">
                    <ImagePlus className="h-7 w-7" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900">Upload Your Photo</div>
                  <p className="text-xs text-slate-500">PNG, JPG, or WebP. We auto-extract an accent color to match your theme.</p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      {qPhotoPreview ? 'Change Photo' : 'Choose Photo'}
                    </button>
                    {qPhotoPreview && (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600"
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: qExtractedColor }} />
                        Matched
                      </span>
                    )}
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleQuickPhoto(f);
                    }}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Full Name *</label>
                  <input
                    required
                    className="input-field"
                    value={qName}
                    onChange={(e) => setQName(e.target.value)}
                    placeholder="Jordan Patel"
                  />
                </div>
                <div>
                  <label className="label-text">Role / Title *</label>
                  <input
                    required
                    className="input-field"
                    value={qRole}
                    onChange={(e) => setQRole(e.target.value)}
                    placeholder="Full-Stack Developer"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="label-text">Location</label>
                  <input
                    className="input-field"
                    value={qLocation}
                    onChange={(e) => setQLocation(e.target.value)}
                    placeholder="Austin, TX · Remote"
                  />
                </div>
                <div>
                  <label className="label-text">Years Exp.</label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    className="input-field"
                    value={qExp}
                    onChange={(e) => setQExp(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="label-text">About You (rough notes are totally fine)</label>
                <textarea
                  rows={3}
                  className="input-field resize-none"
                  value={qNotes}
                  onChange={(e) => setQNotes(e.target.value)}
                  placeholder="E.g. I build React & Node SaaS tools, helped grow onboarding by 35%, love clean UX and AI automations."
                />
              </div>

              <div>
                <label className="label-text">AI Writing Tone</label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { id: 'executive', label: 'Executive' },
                    { id: 'creative', label: 'Creative' },
                    { id: 'technical', label: 'Technical' },
                    { id: 'minimal', label: 'Minimal' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setQTone(t.id)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        qTone === t.id
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" onClick={() => setShowQuickModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-accent px-5">
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {creating ? 'Generating Portfolio…' : 'Generate Portfolio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
