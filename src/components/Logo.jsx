import React from 'react';

export function Logo({ size = 'md', dark = false }) {
  const box = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-8 w-8 rounded-xl';
  const text = size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${box} inline-flex items-center justify-center bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 text-white shadow-sm ring-1 ring-inset ring-white/20`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19V6a1 1 0 0 1 1-1h13" />
          <path d="M5 12h9" />
          <circle cx="17" cy="17" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span className={`${text} font-extrabold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
        FolioForge
        <span className="ml-1.5 rounded-full bg-indigo-50 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-inset ring-indigo-200">
          AI
        </span>
      </span>
    </span>
  );
}
