'use client';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@tutoring.test');
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  async function gonder(e: FormEvent) {
    e.preventDefault();
    setHata('');
    setYukleniyor(true);
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, sifre }),
      });
      const data = await r.json();
      if (!r.ok) {
        setHata(data.error || 'Giriş başarısız.');
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      setHata('Sunucuya ulaşılamadı.');
    } finally {
      setYukleniyor(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={gonder} className="card w-full max-w-sm space-y-4 p-8">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Admin Girişi</h1>
          <p className="mt-1 text-sm text-slate-500">Tutoring yönetim paneli</p>
        </div>
        {hata && <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{hata}</div>}
        <label className="block text-sm">
          <span className="mb-1 block text-slate-600">E-posta</span>
          <input className="input w-full" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-slate-600">Şifre</span>
          <input className="input w-full" type="password" value={sifre} onChange={(e) => setSifre(e.target.value)} required />
        </label>
        <button className="btn btn-primary w-full" disabled={yukleniyor}>
          {yukleniyor ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </button>
      </form>
    </div>
  );
}
