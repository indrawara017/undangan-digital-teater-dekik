'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[99999] flex flex-col gap-2.5 w-[calc(100%-2rem)] max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="mac-glass-elevated pointer-events-auto w-full rounded-panel overflow-hidden relative group"
            >
              <div
                className={`absolute top-0 inset-x-0 h-[2px] ${
                  toast.type === 'success'
                    ? 'bg-gradient-to-r from-success-soft via-success to-success-soft'
                    : toast.type === 'warning'
                    ? 'bg-gradient-to-r from-warning-soft via-warning to-warning-soft'
                    : toast.type === 'info'
                    ? 'bg-gradient-to-r from-info-soft via-info to-info-soft'
                    : 'bg-gradient-to-r from-danger-soft via-danger to-danger-soft'
                }`}
              />

              <div className="p-4 flex items-start gap-3.5">
                <div className="shrink-0 mt-0.5">
                  {toast.type === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 text-success" />
                  ) : toast.type === 'warning' ? (
                    <AlertTriangle className="w-5 h-5 text-warning" />
                  ) : toast.type === 'info' ? (
                    <Info className="w-5 h-5 text-info" />
                  ) : (
                    <XCircle className="w-5 h-5 text-danger" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-content tracking-wide font-sans leading-relaxed">
                    {toast.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  aria-label="Tutup notifikasi"
                  className="shrink-0 text-content-muted hover:text-content transition-colors focus:outline-none p-1 hover:bg-glass-hover rounded-compact cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    return {
      showToast: (message: string, type: ToastType = 'success') => {
        console.log(`[Toast Fallback - ${type}]: ${message}`);
        if (typeof window !== 'undefined') {
          window.alert(message);
        }
      },
    };
  }
  return context;
};
