'use client';
import { useState } from 'react';
import { get, patch } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { para } from '@/lib/format';
import { Badge, Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';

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
        <div className="grid gap-4 lg:grid-cols-2">
          {data.map((t) => (
            <div key={t.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-900">{t.user.ad}</div>
                  <div className="text-xs text-slate-400">{t.user.email}</div>
                </div>
                {t.onayli ? <Badge color="green">Onaylı</Badge> : <Badge color="amber">Onay bekliyor</Badge>}
              </div>
              <p className="mt-3 text-sm text-slate-600">{t.bio || <span className="text-slate-400">Biyografi girilmemiş.</span>}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {t.subjects.length === 0 && <span className="text-xs text-slate-400">Ders seçilmemiş</span>}
                {t.subjects.map((s) => (
                  <Badge key={s.id} color="indigo">
                    {s.ad}
                  </Badge>
                ))}
              </div>
              <div className="mt-3 flex gap-4 text-xs text-slate-500">
                <span>{para(t.saatlikUcret)} / saat</span>
                <span>{t.deneyimYili} yıl deneyim</span>
                <span>{t.ortalamaPuan ? `★ ${t.ortalamaPuan} (${t.yorumSayisi})` : 'Yorum yok'}</span>
              </div>
              <div className="mt-4">
                {t.onayli ? (
                  <button className="btn btn-ghost" onClick={() => onayla(t, false)}>
                    Onayı kaldır
                  </button>
                ) : (
                  <button className="btn btn-success" onClick={() => onayla(t, true)}>
                    Onayla
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
