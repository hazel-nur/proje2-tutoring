'use client';
import { useState } from 'react';
import { get, patch } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { para } from '@/lib/format';
import { Badge, DataView, Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';

interface Tutor {
  id: string;
  bio: string;
  saatlikUcret: number;
  deneyimYili: number;
  onayli: boolean;
  ortalamaPuan: number | null;
  yorumSayisi: number;
  user: { ad: string; email: string };
  subjects: { id: string; ad: string }[];
}

export default function TutorsPage() {
  const [filtre, setFiltre] = useState<'' | 'false' | 'true'>('false');
  const [hata, setHata] = useState('');
  const { data, error, loading, reload } = useLoad(
    () => get<Tutor[]>(`/tutor-profiles${filtre ? `?onayli=${filtre}` : ''}`),
    [filtre],
  );

  async function onayla(t: Tutor, onayli: boolean) {
    setHata('');
    try {
      await patch(`/tutor-profiles/${t.id}/approve`, { onayli });
    } catch (e) {
      setHata((e as Error).message);
    }
    await reload();
  }

  return (
    <>
      <PageHeader title="Eğitmen Onayı" subtitle="Onaylanmayan eğitmenler öğrencilere görünmez ve randevu alamaz." />
      <div className="mb-4 flex gap-2">
        {([['false', 'Onay bekleyenler'], ['true', 'Onaylılar'], ['', 'Hepsi']] as const).map(([v, ad]) => (
          <button key={v} onClick={() => setFiltre(v)} className={`btn ${filtre === v ? 'btn-primary' : 'btn-ghost'}`}>
            {ad}
          </button>
        ))}
      </div>
      <ErrorBox message={hata || error} />
      {loading && !data ? (
        <Loading />
      ) : !data || data.length === 0 ? (
        <div className="card">
          <Empty>Bu filtrede eğitmen yok.</Empty>
        </div>
      ) : (
        <div className="card">
          <DataView
            satirlar={data}
            anahtar={(t) => t.id}
            kolonlar={[
              {
                baslik: 'Eğitmen',
                goster: (t) => (
                  <>
                    <div className="font-semibold text-slate-900">{t.user.ad}</div>
                    <div className="text-xs text-slate-400">{t.user.email}</div>
                  </>
                ),
              },
              {
                baslik: 'Dersler',
                goster: (t) =>
                  t.subjects.length === 0 ? (
                    <span className="text-xs text-slate-400">Ders seçilmemiş</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {t.subjects.map((s) => (
                        <Badge key={s.id} color="indigo">
                          {s.ad}
                        </Badge>
                      ))}
                    </div>
                  ),
              },
              { baslik: 'Ücret', goster: (t) => `${para(t.saatlikUcret)} / saat`, className: 'whitespace-nowrap' },
              { baslik: 'Deneyim', goster: (t) => `${t.deneyimYili} yıl`, className: 'whitespace-nowrap' },
              { baslik: 'Puan', goster: (t) => (t.ortalamaPuan ? `★ ${t.ortalamaPuan} (${t.yorumSayisi})` : 'Yorum yok'), className: 'whitespace-nowrap' },
              { baslik: 'Durum', goster: (t) => (t.onayli ? <Badge color="green">Onaylı</Badge> : <Badge color="amber">Onay bekliyor</Badge>) },
            ]}
            aksiyon={(t) =>
              t.onayli ? (
                <button className="btn btn-ghost" onClick={() => onayla(t, false)}>
                  Onayı kaldır
                </button>
              ) : (
                <button className="btn btn-success" onClick={() => onayla(t, true)}>
                  Onayla
                </button>
              )
            }
          />
        </div>
      )}
    </>
  );
}
