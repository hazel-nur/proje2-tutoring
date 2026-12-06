'use client';
import { useState } from 'react';
import { DURUMLAR, tarihSaat } from '@/lib/format';
import { Badge, DataView, Empty, ErrorBox, Loading, PageHeader, durumRenk } from '@/components/ui';
import { bookingApi } from '../services/bookingApi';
import { useBookings } from '../hooks/useBookings';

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

export function BookingsPage() {
  const [durum, setDurum] = useState('');
  const [hata, setHata] = useState('');
  const { data, error, loading, reload } = useBookings(durum);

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
          <DataView
            satirlar={data}
            anahtar={(b) => b.id}
            kolonlar={[
              {
                baslik: 'Zaman',
                className: 'whitespace-nowrap',
                goster: (b) => (
                  <>
                    {tarihSaat(b.baslangic)}
                    <div className="text-xs text-slate-400">→ {tarihSaat(b.bitis)}</div>
                  </>
                ),
              },
              { baslik: 'Eğitmen', goster: (b) => b.tutor.user.ad },
              {
                baslik: 'Öğrenci',
                goster: (b) => (
                  <>
                    {b.student.user.ad}
                    {b.studentPackageId && <div className="text-xs text-slate-400">paketten</div>}
                  </>
                ),
              },
              { baslik: 'Durum', goster: (b) => <Badge color={durumRenk(b.durum)}>{DURUMLAR[b.durum] ?? b.durum}</Badge> },
            ]}
            aksiyon={(b) => (
              <div className="flex justify-end gap-2">
                {(SONRAKI[b.durum] ?? []).map((s) => (
                  <button
                    key={s.durum}
                    className={`btn ${s.stil}`}
                    onClick={() => islem(() => bookingApi.setStatus(b.id, s.durum))}
                  >
                    {s.ad}
                  </button>
                ))}
                <button
                  className="btn btn-ghost text-rose-600"
                  onClick={() => {
                    if (confirm('Randevu silinsin mi? (Silinenler sayfasından geri alınabilir.)'))
                      void islem(() => bookingApi.remove(b.id));
                  }}
                >
                  Sil
                </button>
              </div>
            )}
          />
        )}
      </div>
    </>
  );
}
