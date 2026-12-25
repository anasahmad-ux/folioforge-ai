import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  User,
  Briefcase,
  FolderKanban,
  Palette,
  ExternalLink,
  Download,
  Copy,
  Monitor,
  Tablet,
  Smartphone,
  ImagePlus,
  Trash2,
  Plus,
  Check,
  Loader2,
  Wand2,
  Sun,
  Moon,
  RefreshCw
} from 'lucide-react';
import { api } from '../lib/api.js';
import { processUploadedPhoto } from '../lib/colorExtract.js';
import { useToast } from '../components/Toast.jsx';

const TABS = [
  { id: 'identity', label: 'Identity', icon: User },
  { id: 'story', label: 'AI Story', icon: Sparkles },
  { id: 'experience', label: 'Career', icon: Briefcase },
  { id: 'projects', label: 'Work', icon: FolderKanban },
  { id: 'design', label: 'Design', icon: Palette }
];

const ACCENT_SWATCHES = ['#4F46E5', '#2563EB', '#0D9488', '#10B981', '#E11D48', '#D97706', '#7C3AED', '#0F172A'];

const TEMPLATES = [
  { id: 'editorial', name: 'Editorial Serif', desc: 'Warm magazine typography & arch portrait' },
  { id: 'bento', name: 'Bento Grid', desc: 'Clean modern SaaS cards & subtle shadows' },
  { id: 'terminal', name: 'Obsidian Dev', desc: 'Dark technical theme with subtle grid' },
  { id: 'studio', name: 'Bold Studio', desc: 'High-contrast expressive display layout' }
];

function uid(prefix = 'item') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function StudioPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('identity');
  const [viewport, setViewport] = useState('desktop');
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving' | 'unsaved'
  const [previewHtml, setPreviewHtml] = useState('');
  const [aiBusy, setAiBusy] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [slugStatus, setSlugStatus] = useState({ checked: false, available: true });
  const [newSkillText, setNewSkillText] = useState('');

  const fileInputRef = useRef(null);
  const saveTimerRef = useRef(null);
  const previewTimerRef = useRef(null);
  const initialLoadedRef = useRef(false);

  // Load portfolio
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getPortfolio(id);
        if (!active) return;
        setPortfolio(data.portfolio);
        const html = await api.renderPreview(data.portfolio);
        if (active) setPreviewHtml(html);
        initialLoadedRef.current = true;
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, showToast]);

  const flushSave = useCallback(async (doc) => {
    setSaveState('saving');
    try {
      const res = await api.updatePortfolio(doc.id, doc);
      setSaveState('saved');
      if (res.portfolio?.slug && res.portfolio.slug !== doc.slug) {
        setPortfolio((prev) => (prev ? { ...prev, slug: res.portfolio.slug } : prev));
      }
    } catch (err) {
      setSaveState('unsaved');
      showToast(`Save error: ${err.message}`, 'error');
    }
  }, [showToast]);

  // Debounced auto-save + live preview render
  useEffect(() => {
    if (!portfolio || !initialLoadedRef.current) return;

    setSaveState('unsaved');
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => flushSave(portfolio), 850);

    clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(async () => {
      try {
        const html = await api.renderPreview(portfolio);
        setPreviewHtml(html);
      } catch {
        // Ignore transient preview errors while typing
      }
    }, 280);

    return () => {
      clearTimeout(saveTimerRef.current);
      clearTimeout(previewTimerRef.current);
    };
  }, [portfolio, flushSave]);

  // Debounced slug check
  useEffect(() => {
    if (!portfolio?.slug) return;
    const t = setTimeout(async () => {
      try {
        const res = await api.checkSlug(portfolio.slug, portfolio.id);
        setSlugStatus({ checked: true, available: res.available, normalized: res.slug });
      } catch {
        setSlugStatus({ checked: false, available: true });
      }
    }, 350);
    return () => clearTimeout(t);
  }, [portfolio?.slug, portfolio?.id]);

  // Nested state updaters
  const updateRoot = (patch) => setPortfolio((p) => ({ ...p, ...patch }));
  const updateProfile = (patch) => setPortfolio((p) => ({ ...p, profile: { ...p.profile, ...patch } }));
  const updateSocial = (key, val) =>
    setPortfolio((p) => ({
      ...p,
      profile: { ...p.profile, socials: { ...(p.profile.socials || {}), [key]: val } }
    }));
  const updateAi = (patch) => setPortfolio((p) => ({ ...p, ai: { ...p.ai, ...patch } }));
  const updateDesign = (patch) => setPortfolio((p) => ({ ...p, design: { ...p.design, ...patch } }));
  const toggleSection = (key) =>
    setPortfolio((p) => ({
      ...p,
      design: {
        ...p.design,
        sections: { ...(p.design.sections || {}), [key]: !(p.design.sections?.[key] ?? true) }
      }
    }));

  const handlePhotoUpload = async (file) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const { dataUrl, extractedColor } = await processUploadedPhoto(file);
      const uploaded = await api.uploadPhoto(dataUrl);
      updateProfile({ photoUrl: uploaded.photoUrl, extractedColor });
      showToast('Photo uploaded! Dominant accent color extracted.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleGenerateFullCopy = async () => {
    setAiBusy('full');
    try {
      const res = await api.generateCopy({
        name: portfolio.profile.name,
        role: portfolio.profile.role,
        location: portfolio.profile.location,
        yearsExp: portfolio.profile.yearsExp,
        rawNotes: portfolio.profile.rawNotes,
        tone: portfolio.ai.tone || 'executive',
        projectsCount: portfolio.projects.length
      });
      setPortfolio((p) => ({
        ...p,
        ai: {
          ...p.ai,
          heroHeadline: res.heroHeadline,
          heroSubheadline: res.heroSubheadline,
          bio: res.bio,
          recruiterPitch: res.recruiterPitch,
          highlights: res.highlights || p.ai.highlights,
          lastGeneratedAt: new Date().toISOString(),
          providerUsed: res.providerUsed
        },
        skills:
          (p.skills.core?.length || 0) === 0 && res.suggestedSkills
            ? res.suggestedSkills
            : p.skills
      }));
      showToast(res.note || 'AI copy generated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAiBusy('');
    }
  };

  const handlePolishBullets = async (expId) => {
    const target = portfolio.experience.find((e) => e.id === expId);
    if (!target) return;
    setAiBusy(`exp-${expId}`);
    try {
      const res = await api.polishBullets({
        text: (target.bullets || []).join('\n'),
        role: target.role || portfolio.profile.role
      });
      setPortfolio((p) => ({
        ...p,
        experience: p.experience.map((e) => (e.id === expId ? { ...e, bullets: res.bullets } : e))
      }));
      showToast('Experience bullets polished with AI!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAiBusy('');
    }
  };

  const handleEnhanceProject = async (projId) => {
    const target = portfolio.projects.find((pr) => pr.id === projId);
    if (!target) return;
    setAiBusy(`proj-${projId}`);
    try {
      const res = await api.enhanceProject({
        title: target.title,
        description: target.description,
        tech: target.tech,
        metric: target.metric
      });
      setPortfolio((p) => ({
        ...p,
        projects: p.projects.map((pr) =>
          pr.id === projId
            ? {
                ...pr,
                tagline: res.tagline || pr.tagline,
                description: res.description || pr.description,
                metric: res.metric || pr.metric
              }
            : pr
        )
      }));
      showToast('Project copy enhanced!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAiBusy('');
    }
  };

  const handleSuggestSkills = async () => {
    setAiBusy('skills');
    try {
      const res = await api.suggestSkills({
        role: portfolio.profile.role,
        rawNotes: portfolio.profile.rawNotes
      });
      if (res.skills) {
        updateRoot({ skills: res.skills });
        showToast('Suggested skills added for your role!');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAiBusy('');
    }
  };

  const addCoreSkills = (rawText) => {
    const incoming = String(rawText || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;
    setPortfolio((p) => {
      const existing = p.skills?.core || [];
      const seen = new Set(existing.map((s) => s.toLowerCase()));
      const merged = [...existing];
      for (const skill of incoming) {
        if (!seen.has(skill.toLowerCase())) {
          seen.add(skill.toLowerCase());
          merged.push(skill);
        }
      }
      return {
        ...p,
        skills: { ...(p.skills || { core: [], tools: [], soft: [] }), core: merged }
      };
    });
    setNewSkillText('');
  };

  const removeCoreSkill = (skillToRemove) => {
    setPortfolio((p) => ({
      ...p,
      skills: {
        ...(p.skills || { core: [], tools: [], soft: [] }),
        core: (p.skills?.core || []).filter((s) => s !== skillToRemove)
      }
    }));
  };

  const handleCopyLiveUrl = () => {
    const url = `${window.location.origin}/portfolio/${portfolio.slug}`;
    navigator.clipboard?.writeText(url).then(
      () => showToast(`Copied ${url}`),
      () => showToast(url, 'info')
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
          <span className="text-sm font-medium text-slate-500">Opening Portfolio Studio…</span>
        </div>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Portfolio not found</h1>
        <Link to="/dashboard" className="btn-primary">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const previewWidth =
    viewport === 'mobile' ? 'max-w-[390px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'max-w-full';

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
      {/* Studio Top Bar */}
      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link to="/dashboard" className="btn-ghost px-2 py-1.5 text-xs" title="Back to dashboard">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <span className="h-5 w-px bg-slate-200" />
          <input
            type="text"
            value={portfolio.title}
            onChange={(e) => updateRoot({ title: e.target.value })}
            className="w-40 truncate rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-400 focus:bg-white sm:w-64"
            aria-label="Portfolio title"
          />
          <span className="hidden items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 md:inline-flex">
            {saveState === 'saving' ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" /> Saving…
              </>
            ) : saveState === 'unsaved' ? (
              'Editing…'
            ) : (
              <>
                <Check className="h-3 w-3 text-emerald-600" /> Saved
              </>
            )}
          </span>
        </div>

        {/* Viewport switch */}
        <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 lg:flex">
          {[
            { id: 'desktop', icon: Monitor, title: 'Desktop view' },
            { id: 'tablet', icon: Tablet, title: 'Tablet view' },
            { id: 'mobile', icon: Smartphone, title: 'Mobile view' }
          ].map((v) => (
            <button
              key={v.id}
              type="button"
              title={v.title}
              onClick={() => setViewport(v.id)}
              className={`rounded-lg p-1.5 transition ${
                viewport === v.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <v.icon className="h-4 w-4" />
            </button>
          ))}
        </div>

        {/* Publish & export actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleCopyLiveUrl}
            className="btn-secondary hidden px-2.5 py-1.5 text-xs sm:inline-flex"
            title="Copy localhost URL"
          >
            <Copy className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Copy Link</span>
          </button>
          <a
            href={`/api/portfolios/${portfolio.id}/export`}
            className="btn-secondary px-2.5 py-1.5 text-xs"
            title="Download single standalone HTML file"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export</span>
          </a>
          <a
            href={`/portfolio/${portfolio.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => flushSave(portfolio)}
            className="btn-accent px-3 py-1.5 text-xs"
          >
            <span>Open Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Editor Panel */}
        <aside className="flex w-full shrink-0 flex-col border-r border-slate-200 bg-white lg:w-[440px] xl:w-[470px]">
          {/* Section Tabs */}
          <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50/60 px-2 pt-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex flex-col items-center gap-1 rounded-t-xl border-b-2 px-1 py-2.5 text-[11px] font-semibold transition ${
                  tab === t.id
                    ? 'border-indigo-600 bg-white text-indigo-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <t.icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {/* Scrollable Form Body */}
          <div className="studio-scroll flex-1 overflow-y-auto p-5">
            {/* TAB 1: IDENTITY & PHOTO */}
            {tab === 'identity' && (
              <div className="space-y-5">
                {/* Photo Dropzone */}
                <div>
                  <label className="label-text">Your Portrait Photo</label>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const f = e.dataTransfer.files?.[0];
                      if (f) handlePhotoUpload(f);
                    }}
                    className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-4 transition hover:border-indigo-300"
                  >
                    {portfolio.profile.photoUrl ? (
                      <img
                        src={portfolio.profile.photoUrl}
                        alt="Portrait"
                        className="h-24 w-20 shrink-0 rounded-xl border border-white object-cover object-top shadow"
                      />
                    ) : (
                      <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200">
                        <ImagePlus className="h-7 w-7" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-xs text-slate-600">
                        Drag &amp; drop a single photo or browse. Auto-resizes &amp; detects your accent color.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          {uploadingPhoto ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          {portfolio.profile.photoUrl ? 'Replace Photo' : 'Upload Photo'}
                        </button>
                        {portfolio.profile.photoUrl && (
                          <button
                            type="button"
                            onClick={() => updateProfile({ photoUrl: '' })}
                            className="btn-ghost px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handlePhotoUpload(f);
                        }}
                      />
                    </div>
                  </div>

                  {/* Frame Shape Picker */}
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {[
                      { id: 'arch', label: 'Arch' },
                      { id: 'circle', label: 'Circle' },
                      { id: 'rounded', label: 'Rounded' },
                      { id: 'square', label: 'Editorial' }
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => updateProfile({ photoShape: s.id })}
                        className={`rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                          portfolio.profile.photoShape === s.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Full Name</label>
                    <input
                      className="input-field"
                      value={portfolio.profile.name}
                      onChange={(e) => updateProfile({ name: e.target.value })}
                      placeholder="Alex Rivera"
                    />
                  </div>
                  <div>
                    <label className="label-text">Years Experience</label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      className="input-field"
                      value={portfolio.profile.yearsExp}
                      onChange={(e) => updateProfile({ yearsExp: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="label-text">Role / Professional Title</label>
                  <input
                    className="input-field"
                    value={portfolio.profile.role}
                    onChange={(e) => updateProfile({ role: e.target.value })}
                    placeholder="Senior Product Designer & Frontend Engineer"
                  />
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Location</label>
                    <input
                      className="input-field"
                      value={portfolio.profile.location}
                      onChange={(e) => updateProfile({ location: e.target.value })}
                      placeholder="New York, NY"
                    />
                  </div>
                  <div>
                    <label className="label-text">Availability Badge</label>
                    <input
                      className="input-field"
                      value={portfolio.profile.availability}
                      onChange={(e) => updateProfile({ availability: e.target.value })}
                      placeholder="Open to work"
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Email</label>
                    <input
                      type="email"
                      className="input-field"
                      value={portfolio.profile.email}
                      onChange={(e) => updateProfile({ email: e.target.value })}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label className="label-text">Phone (Optional)</label>
                    <input
                      className="input-field"
                      value={portfolio.profile.phone}
                      onChange={(e) => updateProfile({ phone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                </div>

                {/* Skills */}
                <div className="border-t border-slate-100 pt-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label className="label-text mb-0">Skills</label>
                    <button
                      type="button"
                      disabled={aiBusy === 'skills'}
                      onClick={handleSuggestSkills}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
                    >
                      {aiBusy === 'skills' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      AI Suggest
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="input-field py-2 text-xs"
                      value={newSkillText}
                      onChange={(e) => setNewSkillText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          addCoreSkills(newSkillText);
                        }
                      }}
                      placeholder="Type a skill (or comma-separated) and press Enter"
                    />
                    <button
                      type="button"
                      onClick={() => addCoreSkills(newSkillText)}
                      className="btn-secondary shrink-0 px-3 py-2 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                  {(portfolio.skills?.core || []).length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {(portfolio.skills?.core || []).map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800"
                        >
                          {skill}
                          <button
                            type="button"
                            onClick={() => removeCoreSkill(skill)}
                            className="ml-0.5 rounded-full text-indigo-500 transition hover:text-rose-600"
                            aria-label={`Remove ${skill}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-slate-400">
                      Add your top skills here — they sync directly to your portfolio&apos;s Skills section.
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <label className="label-text">Social &amp; Web Links</label>
                  <div className="space-y-2.5">
                    {[
                      { key: 'github', label: 'GitHub', ph: 'https://github.com/username' },
                      { key: 'linkedin', label: 'LinkedIn', ph: 'https://linkedin.com/in/username' },
                      { key: 'twitter', label: 'X / Twitter', ph: 'https://x.com/username' },
                      { key: 'dribbble', label: 'Dribbble / Behance', ph: 'https://dribbble.com/username' },
                      { key: 'website', label: 'Personal Website', ph: 'https://yourdomain.com' }
                    ].map((s) => (
                      <div key={s.key} className="flex items-center gap-2">
                        <span className="w-24 shrink-0 text-xs font-medium text-slate-500">{s.label}</span>
                        <input
                          className="input-field py-2 text-xs"
                          value={portfolio.profile.socials?.[s.key] || ''}
                          onChange={(e) => updateSocial(s.key, e.target.value)}
                          placeholder={s.ph}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: AI STORY */}
            {tab === 'story' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 to-violet-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800">
                      <Sparkles className="h-3.5 w-3.5" /> Free AI Copywriter
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-600 shadow-sm">
                      {portfolio.ai.providerUsed === 'gemini' ? 'Gemini' : 'Local AI'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Write rough bullet notes about what you do, pick a tone, and click generate to rewrite your hero headline, bio, pitch, and metrics.
                  </p>

                  <textarea
                    rows={3}
                    className="input-field mt-3 resize-none text-xs"
                    value={portfolio.profile.rawNotes}
                    onChange={(e) => updateProfile({ rawNotes: e.target.value })}
                    placeholder="E.g. Built React dashboards for 50k users, cut load times by 45%, passionate about clean design and AI tools."
                  />

                  <div className="mt-3 grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'executive', label: 'Executive' },
                      { id: 'creative', label: 'Creative' },
                      { id: 'technical', label: 'Technical' },
                      { id: 'minimal', label: 'Minimal' }
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateAi({ tone: t.id })}
                        className={`rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                          portfolio.ai.tone === t.id
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-white bg-white/80 text-slate-600 hover:bg-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={aiBusy === 'full'}
                    onClick={handleGenerateFullCopy}
                    className="btn-accent mt-3 w-full py-2.5 text-xs"
                  >
                    {aiBusy === 'full' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                    {aiBusy === 'full' ? 'Generating Copy…' : 'Generate Hero & Bio Copy with AI'}
                  </button>
                </div>

                <div>
                  <label className="label-text">Hero Headline</label>
                  <input
                    className="input-field font-medium"
                    value={portfolio.ai.heroHeadline}
                    onChange={(e) => updateAi({ heroHeadline: e.target.value })}
                    placeholder="Designing calm, resilient software..."
                  />
                </div>

                <div>
                  <label className="label-text">Hero Subheadline</label>
                  <textarea
                    rows={2}
                    className="input-field resize-none"
                    value={portfolio.ai.heroSubheadline}
                    onChange={(e) => updateAi({ heroSubheadline: e.target.value })}
                  />
                </div>

                <div>
                  <label className="label-text">About / Bio</label>
                  <textarea
                    rows={5}
                    className="input-field resize-y text-xs leading-relaxed"
                    value={portfolio.ai.bio}
                    onChange={(e) => updateAi({ bio: e.target.value })}
                  />
                </div>

                <div>
                  <label className="label-text">One-Line Pitch</label>
                  <input
                    className="input-field text-xs"
                    value={portfolio.ai.recruiterPitch}
                    onChange={(e) => updateAi({ recruiterPitch: e.target.value })}
                  />
                </div>

                <div>
                  <label className="label-text">Highlight Metrics</label>
                  <div className="space-y-2">
                    {(portfolio.ai.highlights || []).map((h, i) => (
                      <div key={i} className="grid grid-cols-5 gap-2">
                        <input
                          className="input-field col-span-2 py-2 text-xs font-bold"
                          value={h.value}
                          placeholder="5+ yrs"
                          onChange={(e) => {
                            const next = [...portfolio.ai.highlights];
                            next[i] = { ...next[i], value: e.target.value };
                            updateAi({ highlights: next });
                          }}
                        />
                        <input
                          className="input-field col-span-3 py-2 text-xs"
                          value={h.label}
                          placeholder="Experience"
                          onChange={(e) => {
                            const next = [...portfolio.ai.highlights];
                            next[i] = { ...next[i], label: e.target.value };
                            updateAi({ highlights: next });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: EXPERIENCE & EDUCATION */}
            {tab === 'experience' && (
              <div className="space-y-6">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Work Experience</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateRoot({
                          experience: [
                            ...portfolio.experience,
                            {
                              id: uid('exp'),
                              role: '',
                              company: '',
                              location: '',
                              period: '',
                              bullets: ['']
                            }
                          ]
                        })
                      }
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Role
                    </button>
                  </div>

                  <div className="space-y-4">
                    {portfolio.experience.map((exp) => (
                      <div key={exp.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">
                            {exp.role || 'New Role'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={aiBusy === `exp-${exp.id}`}
                              onClick={() => handlePolishBullets(exp.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              {aiBusy === `exp-${exp.id}` ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Sparkles className="h-3 w-3" />
                              )}
                              AI Polish
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateRoot({
                                  experience: portfolio.experience.filter((e) => e.id !== exp.id)
                                })
                              }
                              className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Job Title"
                            value={exp.role}
                            onChange={(e) =>
                              updateRoot({
                                experience: portfolio.experience.map((it) =>
                                  it.id === exp.id ? { ...it, role: e.target.value } : it
                                )
                              })
                            }
                          />
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Company"
                            value={exp.company}
                            onChange={(e) =>
                              updateRoot({
                                experience: portfolio.experience.map((it) =>
                                  it.id === exp.id ? { ...it, company: e.target.value } : it
                                )
                              })
                            }
                          />
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Period (e.g. 2022 — Present)"
                            value={exp.period}
                            onChange={(e) =>
                              updateRoot({
                                experience: portfolio.experience.map((it) =>
                                  it.id === exp.id ? { ...it, period: e.target.value } : it
                                )
                              })
                            }
                          />
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Location"
                            value={exp.location}
                            onChange={(e) =>
                              updateRoot({
                                experience: portfolio.experience.map((it) =>
                                  it.id === exp.id ? { ...it, location: e.target.value } : it
                                )
                              })
                            }
                          />
                        </div>
                        <textarea
                          rows={3}
                          className="input-field resize-y text-xs"
                          placeholder="One impact bullet per line..."
                          value={(exp.bullets || []).join('\n')}
                          onChange={(e) =>
                            updateRoot({
                              experience: portfolio.experience.map((it) =>
                                it.id === exp.id ? { ...it, bullets: e.target.value.split('\n') } : it
                              )
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Education */}
                <div className="border-t border-slate-200 pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Education</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateRoot({
                          education: [
                            ...portfolio.education,
                            { id: uid('edu'), degree: '', school: '', period: '', note: '' }
                          ]
                        })
                      }
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Education
                    </button>
                  </div>
                  <div className="space-y-3">
                    {portfolio.education.map((ed) => (
                      <div key={ed.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">{ed.degree || 'Degree / Program'}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateRoot({ education: portfolio.education.filter((x) => x.id !== ed.id) })
                            }
                            className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <input
                          className="input-field py-2 text-xs"
                          placeholder="Degree or Certification"
                          value={ed.degree}
                          onChange={(e) =>
                            updateRoot({
                              education: portfolio.education.map((x) =>
                                x.id === ed.id ? { ...x, degree: e.target.value } : x
                              )
                            })
                          }
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="School / University"
                            value={ed.school}
                            onChange={(e) =>
                              updateRoot({
                                education: portfolio.education.map((x) =>
                                  x.id === ed.id ? { ...x, school: e.target.value } : x
                                )
                              })
                            }
                          />
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Years (2018 — 2022)"
                            value={ed.period}
                            onChange={(e) =>
                              updateRoot({
                                education: portfolio.education.map((x) =>
                                  x.id === ed.id ? { ...x, period: e.target.value } : x
                                )
                              })
                            }
                          />
                        </div>
                        <input
                          className="input-field py-2 text-xs"
                          placeholder="Honors or focus area (optional)"
                          value={ed.note}
                          onChange={(e) =>
                            updateRoot({
                              education: portfolio.education.map((x) =>
                                x.id === ed.id ? { ...x, note: e.target.value } : x
                              )
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: PROJECTS & SKILLS */}
            {tab === 'projects' && (
              <div className="space-y-6">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Featured Projects</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateRoot({
                          projects: [
                            ...portfolio.projects,
                            {
                              id: uid('proj'),
                              title: '',
                              category: 'Web App',
                              tagline: '',
                              description: '',
                              tech: [],
                              metric: '',
                              liveUrl: '',
                              repoUrl: ''
                            }
                          ]
                        })
                      }
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Project
                    </button>
                  </div>

                  <div className="space-y-4">
                    {portfolio.projects.map((proj) => (
                      <div key={proj.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">{proj.title || 'New Project'}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={aiBusy === `proj-${proj.id}`}
                              onClick={() => handleEnhanceProject(proj.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              {aiBusy === `proj-${proj.id}` ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Sparkles className="h-3 w-3" />
                              )}
                              AI Enhance
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateRoot({
                                  projects: portfolio.projects.filter((pr) => pr.id !== proj.id)
                                })
                              }
                              className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Project Title"
                            value={proj.title}
                            onChange={(e) =>
                              updateRoot({
                                projects: portfolio.projects.map((pr) =>
                                  pr.id === proj.id ? { ...pr, title: e.target.value } : pr
                                )
                              })
                            }
                          />
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Category (SaaS, App…)"
                            value={proj.category}
                            onChange={(e) =>
                              updateRoot({
                                projects: portfolio.projects.map((pr) =>
                                  pr.id === proj.id ? { ...pr, category: e.target.value } : pr
                                )
                              })
                            }
                          />
                        </div>
                        <input
                          className="input-field py-2 text-xs"
                          placeholder="Short Tagline"
                          value={proj.tagline}
                          onChange={(e) =>
                            updateRoot({
                              projects: portfolio.projects.map((pr) =>
                                pr.id === proj.id ? { ...pr, tagline: e.target.value } : pr
                              )
                            })
                          }
                        />
                        <textarea
                          rows={2}
                          className="input-field resize-none text-xs"
                          placeholder="Project description & outcome..."
                          value={proj.description}
                          onChange={(e) =>
                            updateRoot({
                              projects: portfolio.projects.map((pr) =>
                                pr.id === proj.id ? { ...pr, description: e.target.value } : pr
                              )
                            })
                          }
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Tech (comma separated)"
                            value={(proj.tech || []).join(', ')}
                            onChange={(e) =>
                              updateRoot({
                                projects: portfolio.projects.map((pr) =>
                                  pr.id === proj.id
                                    ? {
                                        ...pr,
                                        tech: e.target.value
                                          .split(',')
                                          .map((t) => t.trim())
                                          .filter(Boolean)
                                      }
                                    : pr
                                )
                              })
                            }
                          />
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Impact Metric (4.2k stars)"
                            value={proj.metric}
                            onChange={(e) =>
                              updateRoot({
                                projects: portfolio.projects.map((pr) =>
                                  pr.id === proj.id ? { ...pr, metric: e.target.value } : pr
                                )
                              })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="Live Demo URL"
                            value={proj.liveUrl}
                            onChange={(e) =>
                              updateRoot({
                                projects: portfolio.projects.map((pr) =>
                                  pr.id === proj.id ? { ...pr, liveUrl: e.target.value } : pr
                                )
                              })
                            }
                          />
                          <input
                            className="input-field py-2 text-xs"
                            placeholder="GitHub / Source URL"
                            value={proj.repoUrl}
                            onChange={(e) =>
                              updateRoot({
                                projects: portfolio.projects.map((pr) =>
                                  pr.id === proj.id ? { ...pr, repoUrl: e.target.value } : pr
                                )
                              })
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Skills */}
                <div className="border-t border-slate-200 pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Skills &amp; Toolkit</h3>
                    <button
                      type="button"
                      disabled={aiBusy === 'skills'}
                      onClick={handleSuggestSkills}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      {aiBusy === 'skills' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      AI Suggest Skills
                    </button>
                  </div>
                  <div className="space-y-3">
                    {[
                      { key: 'core', label: 'Core Capabilities' },
                      { key: 'tools', label: 'Tools & Stack' },
                      { key: 'soft', label: 'Leadership & Craft' }
                    ].map((grp) => (
                      <div key={grp.key}>
                        <label className="label-text">{grp.label} (comma separated)</label>
                        <input
                          className="input-field py-2 text-xs"
                          value={(portfolio.skills?.[grp.key] || []).join(', ')}
                          onChange={(e) =>
                            updateRoot({
                              skills: {
                                ...portfolio.skills,
                                [grp.key]: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean)
                              }
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: DESIGN & PUBLISH */}
            {tab === 'design' && (
              <div className="space-y-6">
                {/* Template Selector */}
                <div>
                  <label className="label-text">Portfolio Template</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          updateDesign({
                            template: tpl.id,
                            colorMode: tpl.id === 'terminal' ? 'dark' : portfolio.design.colorMode,
                            fontPairing:
                              tpl.id === 'terminal' ? 'tech' : tpl.id === 'bento' ? 'modern' : 'editorial'
                          })
                        }
                        className={`rounded-xl border p-3 text-left transition ${
                          portfolio.design.template === tpl.id
                            ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900">{tpl.name}</div>
                        <div className="mt-1 text-[11px] leading-snug text-slate-500">{tpl.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Mode & Font */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-text">Appearance</label>
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={() => updateDesign({ colorMode: 'light' })}
                        className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold ${
                          portfolio.design.colorMode === 'light'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500'
                        }`}
                      >
                        <Sun className="h-3.5 w-3.5" /> Light
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDesign({ colorMode: 'dark' })}
                        className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold ${
                          portfolio.design.colorMode === 'dark'
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'text-slate-500'
                        }`}
                      >
                        <Moon className="h-3.5 w-3.5" /> Dark
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="label-text">Font Pairing</label>
                    <select
                      className="input-field py-2 text-xs"
                      value={portfolio.design.fontPairing || 'editorial'}
                      onChange={(e) => updateDesign({ fontPairing: e.target.value })}
                    >
                      <option value="editorial">Instrument Serif + Inter</option>
                      <option value="modern">Plus Jakarta Sans</option>
                      <option value="tech">Space Grotesk + Mono</option>
                    </select>
                  </div>
                </div>

                {/* Accent Color + Match Photo */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="label-text mb-0">Accent Color</label>
                    {portfolio.profile.extractedColor && (
                      <button
                        type="button"
                        onClick={() => updateDesign({ accentColor: portfolio.profile.extractedColor })}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-300"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: portfolio.profile.extractedColor }}
                        />
                        Match Photo
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateDesign({ accentColor: hex })}
                        className={`h-8 w-8 rounded-full border-2 transition ${
                          portfolio.design.accentColor === hex ? 'scale-110 border-slate-900' : 'border-white shadow'
                        }`}
                        style={{ background: hex }}
                        aria-label={`Set accent ${hex}`}
                      />
                    ))}
                    <input
                      type="color"
                      value={portfolio.design.accentColor || '#4F46E5'}
                      onChange={(e) => updateDesign({ accentColor: e.target.value })}
                      className="h-8 w-10 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                      title="Custom hex color"
                    />
                  </div>
                </div>

                {/* Sections */}
                <div>
                  <label className="label-text">Visible Sections</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { key: 'stats', label: 'Highlight Stats' },
                      { key: 'about', label: 'About Bio' },
                      { key: 'experience', label: 'Experience' },
                      { key: 'projects', label: 'Projects' },
                      { key: 'skills', label: 'Skills' },
                      { key: 'education', label: 'Education' },
                      { key: 'contact', label: 'Contact CTA' }
                    ].map((s) => {
                      const on = portfolio.design.sections?.[s.key] ?? true;
                      return (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => toggleSection(s.key)}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition ${
                            on
                              ? 'border-indigo-200 bg-indigo-50/70 text-indigo-800'
                              : 'border-slate-200 bg-white text-slate-400'
                          }`}
                        >
                          <span>{s.label}</span>
                          <span className={`h-2 w-2 rounded-full ${on ? 'bg-indigo-600' : 'bg-slate-300'}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Localhost URL Slug */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <label className="label-text">Localhost Website URL</label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-indigo-500">
                    <span className="shrink-0 bg-slate-100 px-2.5 py-2 font-mono text-[11px] text-slate-500">
                      /portfolio/
                    </span>
                    <input
                      className="w-full px-2.5 py-2 font-mono text-xs text-slate-900"
                      value={portfolio.slug}
                      onChange={(e) =>
                        updateRoot({
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')
                        })
                      }
                    />
                  </div>
                  {slugStatus.checked && (
                    <p
                      className={`mt-1.5 text-[11px] font-medium ${
                        slugStatus.available ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {slugStatus.available
                        ? `Available at ${window.location.origin}/portfolio/${slugStatus.normalized || portfolio.slug}`
                        : 'Already in use — a unique suffix will be added automatically on save.'}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Live Preview Canvas */}
        <main className="hidden flex-1 flex-col overflow-hidden bg-slate-200/70 p-4 lg:flex">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <div className="flex items-center gap-2 rounded-lg bg-white/90 px-3 py-1 font-mono text-[11px] text-slate-600 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {window.location.origin}/portfolio/{portfolio.slug}
            </div>
            <button
              type="button"
              onClick={async () => {
                const html = await api.renderPreview(portfolio);
                setPreviewHtml(html);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-sm hover:bg-white"
            >
              <RefreshCw className="h-3 w-3" /> Refresh
            </button>
          </div>

          <div className="flex flex-1 justify-center overflow-hidden">
            <div
              className={`h-full w-full ${previewWidth} overflow-hidden rounded-2xl border border-slate-300/80 bg-white shadow-elevated transition-all duration-300`}
            >
              <iframe
                srcDoc={previewHtml}
                title="Live Portfolio Preview"
                className="h-full w-full border-0 bg-white"
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
