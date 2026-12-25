import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, CheckCircle2, KeyRound, ShieldCheck, Loader2, Trash2 } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { useAuth } from '../components/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { api } from '../lib/api.js';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [provider, setProvider] = useState(user?.aiSettings?.provider || 'local');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name, provider };
      if (geminiApiKey.trim()) payload.geminiApiKey = geminiApiKey.trim();
      const data = await api.updateSettings(payload);
      setUser(data.user);
      setGeminiApiKey('');
      showToast('Settings saved.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await api.testGemini(geminiApiKey);
      showToast(`Connected successfully to ${res.model}!`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setTesting(false);
    }
  };

  const handleRemoveKey = async () => {
    try {
      const data = await api.updateSettings({ clearGeminiKey: true });
      setUser(data.user);
      setProvider('local');
      setGeminiApiKey('');
      showToast('Gemini key removed. Using Free Local AI.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/dashboard">
            <Logo />
          </Link>
          <Link to="/dashboard" className="btn-secondary py-2 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Settings &amp; AI Engine</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          FolioForge works 100% free out of the box with no API key required. Optionally connect a free Google Gemini API key anytime.
        </p>

        <form onSubmit={handleSave} className="mt-8 space-y-6">
          {/* Account */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
            <h2 className="text-base font-bold text-slate-900">Account Profile</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Display Name</label>
                <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="label-text">Email (Local Account)</label>
                <input className="input-field bg-slate-50 text-slate-500" value={user?.email || ''} disabled />
              </div>
            </div>
          </section>

          {/* AI Provider Choice */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">AI Copywriting Provider</h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                Always Free
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setProvider('local')}
                className={`rounded-2xl border p-4 text-left transition ${
                  provider === 'local'
                    ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Built-in Free Local AI
                  </span>
                  {provider === 'local' && <CheckCircle2 className="h-4 w-4 text-indigo-600" />}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Default engine. Zero API keys, zero rate limits, works offline, and generates role-aware copy &amp; skill stacks instantly.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setProvider('gemini')}
                className={`rounded-2xl border p-4 text-left transition ${
                  provider === 'gemini'
                    ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    Google Gemini (Free Key)
                  </span>
                  {provider === 'gemini' && <CheckCircle2 className="h-4 w-4 text-indigo-600" />}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Optional live LLM generation powered by <code className="font-mono text-[11px]">gemini-helium</code> via your own free Google AI Studio key. Falls back to Local AI automatically if offline.
                </p>
              </button>
            </div>

            {provider === 'gemini' && (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="label-text mb-0 flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5" /> Free Gemini API Key
                  </label>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Get a free key from Google AI Studio ↗
                  </a>
                </div>
                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="password"
                    className="input-field flex-1 font-mono text-xs"
                    placeholder={
                      user?.aiSettings?.hasGeminiKey
                        ? '•••••••••••••••• (Key already saved — paste to replace)'
                        : 'AIza...'
                    }
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleTest}
                    className="btn-secondary shrink-0 text-xs"
                  >
                    {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    Test Connection
                  </button>
                </div>
                {user?.aiSettings?.hasGeminiKey && (
                  <button
                    type="button"
                    onClick={handleRemoveKey}
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove saved key
                  </button>
                )}
              </div>
            )}
          </section>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary px-6">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save Settings
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
