import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Sparkles, CheckCircle2, ShieldCheck, Globe, Loader2 } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { useAuth } from '../components/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';

export default function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = (() => {
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isSignup) {
        const res = await signup(name, email, password);
        showToast('Account created! Welcome to FolioForge AI.');
        navigate(res.starterPortfolioId ? `/studio/${res.starterPortfolioId}` : '/dashboard');
      } else {
        await login(email, password);
        showToast('Signed in successfully.');
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await login('demo@folioforge.local', 'DemoPass123!');
      showToast('Signed in to the demo studio.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Could not log in to demo account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      {/* Left Form Panel */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <Link to="/" className="hover:opacity-90">
            <Logo />
          </Link>
          <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-slate-900">
            ← Back to Home
          </Link>
        </div>

        <div className="mx-auto my-12 w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              {isSignup ? 'Create your free account' : 'Welcome back'}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {isSignup
                ? 'Build and host unlimited AI-crafted portfolio websites on localhost — 100% free.'
                : 'Sign in to manage, edit, and publish your portfolio websites.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div>
                <label className="label-text" htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="input-field"
                />
              </div>
            )}

            <div>
              <label className="label-text" htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="auth-password">Password</label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'}
                  className="input-field pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {isSignup && password.length > 0 && (
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-full transition ${
                        strength >= lvl
                          ? lvl <= 1
                            ? 'bg-rose-500'
                            : lvl === 2
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                          : 'bg-slate-200'
                      }`}
                    />
                  ))}
                  <span className="ml-2 text-[11px] font-medium text-slate-500">
                    {strength <= 1 ? 'Weak' : strength === 2 ? 'Fair' : strength === 3 ? 'Good' : 'Strong'}
                  </span>
                </div>
              )}
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isSignup ? 'Create Free Account' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs font-medium text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            OR EXPLORE INSTANTLY
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleDemoLogin}
            className="btn-secondary w-full py-2.5"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" />
            Try Demo Account (Maya Lin)
          </button>

          <p className="mt-6 text-center text-sm text-slate-600">
            {isSignup ? 'Already have an account?' : "Don't have an account yet?"}{' '}
            <Link
              to={isSignup ? '/login' : '/signup'}
              className="font-semibold text-indigo-600 hover:underline"
            >
              {isSignup ? 'Log in' : 'Sign up free'}
            </Link>
          </p>
        </div>

        <p className="text-xs text-slate-400">
          Stored privately on your local machine · Password hashed with scrypt · 100% free
        </p>
      </div>

      {/* Right Visual Showcase Panel */}
      <div className="relative hidden overflow-hidden bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Free AI Portfolio SaaS
          </span>
          <h2 className="mt-6 max-w-md font-serif text-4xl leading-tight">
            Turn one portrait photo and rough notes into a portfolio that stands out.
          </h2>
        </div>

        <div className="relative my-8 rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-md shadow-elevated">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-mono">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              localhost:4173/portfolio/maya-lin
            </span>
            <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 font-semibold text-indigo-200">Live</span>
          </div>
          <div className="grid grid-cols-5 items-center gap-4 rounded-xl bg-white p-4 text-slate-900">
            <div className="col-span-3 space-y-2">
              <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                Open to select roles
              </span>
              <div className="font-serif text-xl leading-tight">
                Designing calm, resilient software powered by AI.
              </div>
              <p className="text-[11px] text-slate-500">
                Senior Product Engineer · San Francisco, CA
              </p>
              <div className="flex gap-2 pt-1">
                <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-[10px] font-semibold text-white">
                  Explore Work
                </span>
                <span className="rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-700">
                  Contact
                </span>
              </div>
            </div>
            <div className="col-span-2 overflow-hidden rounded-t-full rounded-b-xl border border-slate-200 bg-slate-100">
              <img
                src="/uploads/demo-portrait.svg"
                alt="Demo portfolio portrait"
                className="h-36 w-full object-cover object-top"
              />
            </div>
          </div>
        </div>

        <div className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs text-slate-300">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>Zero subscription or credit card needed</span>
          </div>
          <div className="flex items-start gap-2">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
            <span>Real localhost hosting + HTML export</span>
          </div>
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
            <span>Built-in AI runs completely locally</span>
          </div>
        </div>
      </div>
    </div>
  );
}
