import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, hataMesaji } from './api';

// GET isteği için kısa yol; veri önbelleğe (ve offline için diske) yazılır
export function useGet<T>(key: unknown[], url: string, enabled = true) {
  const q = useQuery({ queryKey: key, queryFn: async () => (await api.get<T>(url)).data, enabled });
  return q;
}

// Mutasyon yardımcısı: hata mesajını state'e koyar, bitince ilgili sorguları yeniler
export function useAction(invalidate: string[][] = []) {
  const qc = useQueryClient();
  const [hata, setHata] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  async function calistir<T>(fn: () => Promise<T>): Promise<T | undefined> {
    setHata('');
    setYukleniyor(true);
    try {
      const sonuc = await fn();
      await Promise.all(invalidate.map((k) => qc.invalidateQueries({ queryKey: k })));
      return sonuc;
    } catch (e) {
      setHata(hataMesaji(e));
      return undefined;
    } finally {
      setYukleniyor(false);
    }
  }
  return { hata, setHata, yukleniyor, calistir };
}
