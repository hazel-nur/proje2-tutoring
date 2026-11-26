'use client';
import { useState } from 'react';
import { del, get, patch } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { tarihSaat } from '@/lib/format';
import { Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';

// Her modülün "silinenler" listesi: GET /x/deleted, geri al: PATCH /x/:id/restore, kalıcı sil: DELETE /x/:id/hard
/* eslint-disable @typescript-eslint/no-explicit-any */
const VARLIKLAR: { yol: string; ad: string; baslik: (r: any) => string; alt: (r: any) => string }[] = [
  { yol: 'users', ad: 'Kullanıcılar', baslik: (r) => r.ad, alt: (r) => `${r.email} · ${r.role}` },
  { yol: 'subjects', ad: 'Dersler', baslik: (r) => r.ad, alt: (r) => r.aciklama ?? '' },
  { yol: 'packages', ad: 'Paketler', baslik: (r) => r.ad, alt: (r) => `${r.dersSayisi} ders · ${r.fiyat} ₺` },
  { yol: 'tutor-profiles', ad: 'Eğitmen profilleri', baslik: (r) => r.user?.ad ?? r.id, alt: (r) => r.user?.email ?? '' },
  { yol: 'student-profiles', ad: 'Öğrenci profilleri', baslik: (r) => r.user?.ad ?? r.id, alt: (r) => r.sinif ?? '' },
  { yol: 'bookings', ad: 'Randevular', baslik: (r) => `${r.tutor?.user?.ad} ↔ ${r.student?.user?.ad}`, alt: (r) => `${tarihSaat(r.baslangic)} · ${r.durum}` },
  { yol: 'reviews', ad: 'Yorumlar', baslik: (r) => `${'★'.repeat(r.puan)} ${r.author?.ad ?? ''}`, alt: (r) => r.yorum ?? '' },
  { yol: 'availabilities', ad: 'Müsaitlikler', baslik: (r) => r.tutor?.user?.ad ?? r.tutorId, alt: (r) => `${tarihSaat(r.baslangic)} → ${tarihSaat(r.bitis)}` },
];

export default function TrashPage() {
  const [sec, setSec] = useState(VARLIKLAR[0]);
  const [hata, setHata] = useState('');
  const [bilgi, setBilgi] = useState('');
  const { data, error, loading, reload } = useLoad(() => get<any[]>(`/${sec.yol}/deleted`), [sec.yol]);

  async function islem(fn: () => Promise<unknown>, mesaj: string) {
    setHata('');
    setBilgi('');
    try {
      await fn();
      setBilgi(mesaj);
    } catch (e) {
      setHata((e as Error).message);
    }
    await reload();
  }

  return (
    <>
      <PageHeader
        title="Silinenler"
        subtitle="Soft delete ile silinen kayıtlar. Geri alabilir ya da kalıcı olarak (hard delete) silebilirsiniz."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {VARLIKLAR.map((v) => (
          <button key={v.yol} onClick={() => setSec(v)} className={`btn ${sec.yol === v.yol ? 'btn-primary' : 'btn-ghost'}`}>
            {v.ad}
          </button>
        ))}
      </div>
      <ErrorBox message={hata || error} />
      {bilgi && <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{bilgi}</div>}
      <div className="card">
        {loading && !data ? (
          <Loading />
        ) : !data || data.length === 0 ? (
          <Empty>{sec.ad} için silinmiş kayıt yok.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-900">{sec.baslik(r)}</div>
                  <div className="truncate text-xs text-slate-500">
                    {sec.alt(r)} · silindi: {tarihSaat(r.deletedAt)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-success" onClick={() => islem(() => patch(`/${sec.yol}/${r.id}/restore`), 'Kayıt geri alındı.')}>
                    Geri al
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => {
                      if (confirm('KALICI silinecek, geri alınamaz. Emin misiniz?'))
                        void islem(() => del(`/${sec.yol}/${r.id}/hard`), 'Kayıt kalıcı olarak silindi.');
                    }}
                  >
                    Kalıcı sil
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
