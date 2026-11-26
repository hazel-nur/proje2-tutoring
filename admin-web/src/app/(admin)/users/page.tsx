'use client';
import { useState } from 'react';
import { del, get, patch } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { ROLLER, tarih } from '@/lib/format';
import { Badge, Empty, ErrorBox, Loading, PageHeader, rolRenk } from '@/components/ui';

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
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="th">Ad</th>
                <th className="th">E-posta</th>
                <th className="th">Rol</th>
                <th className="th">Kayıt</th>
                <th className="th"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="td font-medium">{u.ad}</td>
                  <td className="td text-slate-500">{u.email}</td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <Badge color={rolRenk(u.role)}>{u.role}</Badge>
                      <select className="input py-1 text-xs" value={u.role} onChange={(e) => rolDegistir(u, e.target.value)}>
                        {ROLLER.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="td text-slate-500">{tarih(u.createdAt)}</td>
                  <td className="td text-right">
                    <button className="btn btn-ghost text-rose-600" onClick={() => sil(u)}>
                      Sil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
