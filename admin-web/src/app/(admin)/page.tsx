'use client';
import { get } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { DURUMLAR, para } from '@/lib/format';
import { ErrorBox, Loading, PageHeader } from '@/components/ui';

interface Stats {
  kullanicilar: { toplam: number; rolBazinda: Record<string, number>; silinen: number };
  egitmenler: { toplam: number; onayBekleyen: number };
  randevular: { toplam: number; durumBazinda: Record<string, number> };
  odemeler: { basariliAdet: number; toplamGelir: number };
  aktifPaketler: number;
  yorumlar: { adet: number; ortalamaPuan: number | null };
}

function Kart({ baslik, deger, alt }: { baslik: string; deger: string | number; alt?: string }) {
  return (
    <div className="card p-5">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{baslik}</div>
      <div className="mt-2 text-3xl font-semibold text-slate-900">{deger}</div>
      {alt && <div className="mt-1 text-xs text-slate-400">{alt}</div>}
    </div>
  );
}

function Cubuklar({ veri, etiket }: { veri: Record<string, number>; etiket?: (k: string) => string }) {
  const toplam = Math.max(1, ...Object.values(veri));
  const girdiler = Object.entries(veri);
  if (girdiler.length === 0) return <div className="text-sm text-slate-400">Veri yok.</div>;
  return (
    <div className="space-y-3">
      {girdiler.map(([k, v]) => (
        <div key={k}>
          <div className="mb-1 flex justify-between text-sm">
            <span>{etiket ? etiket(k) : k}</span>
            <span className="font-medium">{v}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${(v / toplam) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { data, error, loading } = useLoad(() => get<Stats>('/stats'));

  return (
    <>
      <PageHeader title="İstatistikler" subtitle="Platformun genel durumu" />
      <ErrorBox message={error} />
      {loading && <Loading />}
      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kart baslik="Kullanıcı" deger={data.kullanicilar.toplam} alt={`${data.kullanicilar.silinen} silinmiş`} />
            <Kart baslik="Eğitmen" deger={data.egitmenler.toplam} alt={`${data.egitmenler.onayBekleyen} onay bekliyor`} />
            <Kart baslik="Randevu" deger={data.randevular.toplam} />
            <Kart baslik="Gelir (simülasyon)" deger={para(data.odemeler.toplamGelir)} alt={`${data.odemeler.basariliAdet} başarılı ödeme`} />
            <Kart baslik="Aktif paket" deger={data.aktifPaketler} />
            <Kart baslik="Yorum" deger={data.yorumlar.adet} alt={data.yorumlar.ortalamaPuan ? `Ortalama ${data.yorumlar.ortalamaPuan} / 5` : 'Henüz puan yok'} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-4 font-semibold">Rollere göre kullanıcılar</h2>
              <Cubuklar veri={data.kullanicilar.rolBazinda} />
            </div>
            <div className="card p-5">
              <h2 className="mb-4 font-semibold">Randevu durumları</h2>
              <Cubuklar veri={data.randevular.durumBazinda} etiket={(k) => DURUMLAR[k] ?? k} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
