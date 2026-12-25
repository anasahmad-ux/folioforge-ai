import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const icon =
    toast?.type === 'error' ? (
      <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
    ) : toast?.type === 'info' ? (
      <Info className="h-4 w-4 text-indigo-400 shrink-0" />
    ) : (
      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
    );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 px-4">
          <div className="flex items-center gap-2.5 rounded-full border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-elevated">
            {icon}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
