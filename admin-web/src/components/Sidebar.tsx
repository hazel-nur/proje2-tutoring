'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const MENU = [
  { href: '/', ad: 'İstatistikler' },
  { href: '/users', ad: 'Kullanıcılar' },
  { href: '/tutors', ad: 'Eğitmen Onayı' },
  { href: '/bookings', ad: 'Randevular' },
  { href: '/trash', ad: 'Silinenler' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [kisi, setKisi] = useState<{ ad: string; email: string } | null>(null);

  useEffect(() => {
    const c = document.cookie.split('; ').find((x) => x.startsWith('tutoring_user='));
    if (c) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setKisi(JSON.parse(decodeURIComponent(decodeURIComponent(c.split('=')[1]))));
      } catch {
        /* görüntüleme amaçlı, önemsiz */
      }
    }
  }, []);

  async function cikis() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="px-5 py-5">
        <div className="text-lg font-bold text-indigo-700">Tutoring</div>
        <div className="text-xs text-slate-400">Admin Paneli</div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {MENU.map((m) => {
          const aktif = m.href === '/' ? pathname === '/' : pathname.startsWith(m.href);
          return (
            <Link
              key={m.href}
              href={m.href}
              className={`block rounded-md px-3 py-2 text-sm font-medium ${
                aktif ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {m.ad}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-slate-200 p-4 text-sm">
        {kisi && (
          <div className="mb-2">
            <div className="font-medium text-slate-800">{kisi.ad}</div>
            <div className="truncate text-xs text-slate-400">{kisi.email}</div>
          </div>
        )}
        <button onClick={cikis} className="btn btn-ghost w-full">
          Çıkış yap
        </button>
      </div>
    </aside>
  );
}
