'use client';
import { useState } from 'react';
import { del, get, patch } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { ROLLER, tarih } from '@/lib/format';
import { Badge, DataView, Empty, ErrorBox, Loading, PageHeader, rolRenk } from '@/components/ui';

interface User {
  id: string;
  ad: string;
  email: string;
  role: string;
  createdAt: string;
}

export default function UsersPage() {
  const [q, setQ] = useState('');
  const [rol, setRol] = useState('');
  const [hata, setHata] = useState('');
  const { data, error, loading, reload } = useLoad(
    () => get<User[]>(`/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(rol ? { role: rol } : {}) })}`),
    [q, rol],
  );

  async function rolDegistir(u: User, yeni: string) {
    if (yeni === u.role) return;
    if (!confirm(`${u.ad} kullanıcısının rolü "${yeni}" olsun mu? (Kullanıcının oturumu kapanır.)`)) return reload();
    setHata('');
    try {
      await patch(`/users/${u.id}/role`, { role: yeni });
    } catch (e) {
      setHata((e as Error).message);
    }
    await reload();
  }

  async function sil(u: User) {
    if (!confirm(`${u.ad} silinsin mi? (Soft delete: "Silinenler" sayfasından geri alınabilir.)`)) return;
    setHata('');
    try {
      await del(`/users/${u.id}`);
    } catch (e) {
      setHata((e as Error).message);
    }
    await reload();
  }

  return (
    <>
      <PageHeader title="Kullanıcılar" subtitle="Roller ve hesap yönetimi" />
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="input w-64" placeholder="Ad veya e-posta ara…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Tüm roller</option>
          {ROLLER.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <ErrorBox message={hata || error} />
      <div className="card overflow-x-auto">
        {loading && !data ? (
          <Loading />
        ) : !data || data.length === 0 ? (
          <Empty>Kullanıcı bulunamadı.</Empty>
        ) : (
          <DataView
            satirlar={data}
            anahtar={(u) => u.id}
            kolonlar={[
              { baslik: 'Ad', goster: (u) => u.ad, className: 'font-medium' },
              { baslik: 'E-posta', goster: (u) => u.email, className: 'text-slate-500' },
              {
                baslik: 'Rol',
                goster: (u) => (
                  <div className="flex items-center gap-2">
                    <Badge color={rolRenk(u.role)}>{u.role}</Badge>
                    <select className="input py-1 text-xs" value={u.role} onChange={(e) => rolDegistir(u, e.target.value)}>
                      {ROLLER.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                ),
              },
              { baslik: 'Kayıt', goster: (u) => tarih(u.createdAt), className: 'text-slate-500' },
            ]}
            aksiyon={(u) => (
              <button className="btn btn-ghost text-rose-600" onClick={() => sil(u)}>
                Sil
              </button>
            )}
          />
        )}
      </div>
    </>
  );
}
