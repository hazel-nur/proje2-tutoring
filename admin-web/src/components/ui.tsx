'use client';
import { ReactNode } from 'react';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex gap-2">{actions}</div>
    </div>
  );
}

const RENK: Record<string, string> = {
  green: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  red: 'bg-rose-100 text-rose-700',
  blue: 'bg-sky-100 text-sky-700',
  gray: 'bg-slate-100 text-slate-600',
  indigo: 'bg-indigo-100 text-indigo-700',
};

export function Badge({ children, color = 'gray' }: { children: ReactNode; color?: keyof typeof RENK }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${RENK[color]}`}>{children}</span>;
}

export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-10 text-center text-sm text-slate-400">{children}</div>;
}

export function Loading() {
  return <div className="px-4 py-10 text-center text-sm text-slate-400">Yükleniyor…</div>;
}

export const rolRenk = (rol: string) =>
  ({ Admin: 'red', Eğitmen: 'indigo', Öğrenci: 'blue', Veli: 'amber' })[rol] as keyof typeof RENK;

export const durumRenk = (d: string) =>
  ({ pending: 'amber', confirmed: 'blue', completed: 'green', cancelled: 'gray' })[d] as keyof typeof RENK;
