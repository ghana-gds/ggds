'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { toast as showToast, type ToastHandle, type ToastOptions } from '@ggds/js';
import { t, type StringsProp } from './util.js';

export type { ToastAction, ToastHandle, ToastOptions, ToastTone } from '@ggds/js';
export type ToastFunction = (options: ToastOptions) => ToastHandle;

const ToastContext = createContext<ToastFunction | null>(null);

export interface ToastProviderProps {
  children: ReactNode;
  strings?: StringsProp;
}

/** Provides the shared @ggds/js toast function. It creates and reuses one polite status region on the page. */
export function ToastProvider({ children, strings }: ToastProviderProps) {
  const closeLabel = t(strings, 'toast.close');
  const value = useMemo<ToastFunction>(() => (options) => showToast({ ...options, closeLabel }), [closeLabel]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

/** Call the returned function with { message, tone, action, timeout }; it returns { dismiss }. */
export function useToast(): ToastFunction {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside a ToastProvider');
  return value;
}
