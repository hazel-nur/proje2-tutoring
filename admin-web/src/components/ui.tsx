'use client';
import { ReactNode, useEffect, useState } from 'react';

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

export interface Kolon<T> {
  baslik: string;
  goster: (satir: T) => ReactNode;
  className?: string;
}

// Çift görünüm: geniş ekranda tablo, dar ekranda kart. "Tablo / Kart" düğmesiyle elle değiştirilebilir.
export function DataView<T>({
  kolonlar,
  satirlar,
  anahtar,
  aksiyon,
}: {
  kolonlar: Kolon<T>[];
  satirlar: T[];
  anahtar: (satir: T) => string;
  aksiyon?: (satir: T) => ReactNode;
}) {
  const [secim, setSecim] = useState<'auto' | 'tablo' | 'kart'>('auto');
  const [genis, setGenis] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const guncelle = () => setGenis(mq.matches);
    guncelle();
    mq.addEventListener('change', guncelle);
    return () => mq.removeEventListener('change', guncelle);
  }, []);
  const gorunen = secim === 'auto' ? (genis ? 'tablo' : 'kart') : secim;

  const dugme = (g: 'tablo' | 'kart', etiket: string) => (
    <button
      type="button"
      aria-pressed={gorunen === g}
      onClick={() => setSecim(g)}
      className={`px-3 py-1.5 text-xs font-medium ${gorunen === g ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
    >
      {etiket}
    </button>
  );

  return (
    <div>
      <div className="flex justify-end border-b border-slate-100 p-2">
        <div className="inline-flex overflow-hidden rounded-md border border-slate-300" role="group" aria-label="Görünüm">
          {dugme('tablo', 'Tablo')}
          {dugme('kart', 'Kart')}
        </div>
      </div>
      {gorunen === 'tablo' ? (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                {kolonlar.map((k) => (
                  <th key={k.baslik} className="th">
                    {k.baslik}
                  </th>
                ))}
                {aksiyon && <th className="th"></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {satirlar.map((r) => (
                <tr key={anahtar(r)} className="hover:bg-slate-50">
                  {kolonlar.map((k) => (
                    <td key={k.baslik} className={`td ${k.className ?? ''}`}>
                      {k.goster(r)}
                    </td>
                  ))}
                  {aksiyon && <td className="td text-right">{aksiyon(r)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-3 p-3 sm:grid-cols-2" data-testid="kart-gorunumu">
          {satirlar.map((r) => (
            <div key={anahtar(r)} className="rounded-lg border border-slate-200 bg-white p-4">
              <dl className="space-y-1.5 text-sm">
                {kolonlar.map((k) => (
                  <div key={k.baslik} className="flex justify-between gap-3">
                    <dt className="shrink-0 text-xs uppercase tracking-wide text-slate-400">{k.baslik}</dt>
                    <dd className="text-right text-slate-700">{k.goster(r)}</dd>
                  </div>
                ))}
              </dl>
              {aksiyon && <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">{aksiyon(r)}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
