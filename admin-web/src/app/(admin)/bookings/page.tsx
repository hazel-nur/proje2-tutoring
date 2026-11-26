'use client';
import { useState } from 'react';
import { del, get, patch } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { DURUMLAR, tarihSaat } from '@/lib/format';
import { Badge, Empty, ErrorBox, Loading, PageHeader, durumRenk } from '@/components/ui';

interface Booking {
  id: string;
  baslangic: string;
  bitis: string;
  durum: string;
  notlar: string | null;
  studentPackageId: string | null;
  tutor: { user: { ad: string } };
  student: { user: { ad: string } };
}

// Durum akışı: pending -> confirmed -> completed ; pending/confirmed -> cancelled
const SONRAKI: Record<string, { durum: string; ad: string; stil: string }[]> = {
  pending: [
    { durum: 'confirmed', ad: 'Onayla', stil: 'btn-success' },
    { durum: 'cancelled', ad: 'İptal', stil: 'btn-ghost' },
  ],
  confirmed: [
    { durum: 'completed', ad: 'Tamamla', stil: 'btn-primary' },
    { durum: 'cancelled', ad: 'İptal', stil: 'btn-ghost' },
  ],
};

export default function BookingsPage() {
  const [durum, setDurum] = useState('');
  const [hata, setHata] = useState('');
  const { data, error, loading, reload } = useLoad(
    () => get<Booking[]>(`/bookings${durum ? `?durum=${durum}` : ''}`),
    [durum],
  );

  async function islem(fn: () => Promise<unknown>) {
    setHata('');
    try {
      await fn();
    } catch (e) {
      setHata((e as Error).message);
    }
    await reload();
  }

  return (
    <>
      <PageHeader title="Randevular" subtitle="Tüm randevuları görüntüle ve durumunu yönet" />
      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => setDurum('')} className={`btn ${durum === '' ? 'btn-primary' : 'btn-ghost'}`}>
          Hepsi
        </button>
        {Object.entries(DURUMLAR).map(([k, v]) => (
          <button key={k} onClick={() => setDurum(k)} className={`btn ${durum === k ? 'btn-primary' : 'btn-ghost'}`}>
            {v}
          </button>
        ))}
      </div>
      <ErrorBox message={hata || error} />
      <div className="card overflow-x-auto">
        {loading && !data ? (
          <Loading />
        ) : !data || data.length === 0 ? (
          <Empty>Randevu yok.</Empty>
        ) : (
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="th">Zaman</th>
                <th className="th">Eğitmen</th>
                <th className="th">Öğrenci</th>
                <th className="th">Durum</th>
                <th className="th"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="td whitespace-nowrap">
                    {tarihSaat(b.baslangic)}
                    <div className="text-xs text-slate-400">→ {tarihSaat(b.bitis)}</div>
                  </td>
                  <td className="td">{b.tutor.user.ad}</td>
                  <td className="td">
                    {b.student.user.ad}
                    {b.studentPackageId && <div className="text-xs text-slate-400">paketten</div>}
                  </td>
                  <td className="td">
                    <Badge color={durumRenk(b.durum)}>{DURUMLAR[b.durum] ?? b.durum}</Badge>
                  </td>
                  <td className="td">
                    <div className="flex justify-end gap-2">
                      {(SONRAKI[b.durum] ?? []).map((s) => (
                        <button
                          key={s.durum}
                          className={`btn ${s.stil}`}
                          onClick={() => islem(() => patch(`/bookings/${b.id}/status`, { durum: s.durum }))}
                        >
                          {s.ad}
                        </button>
                      ))}
                      <button
                        className="btn btn-ghost text-rose-600"
                        onClick={() => {
                          if (confirm('Randevu silinsin mi? (Silinenler sayfasından geri alınabilir.)'))
                            void islem(() => del(`/bookings/${b.id}`));
                        }}
                      >
                        Sil
                      </button>
                    </div>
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
