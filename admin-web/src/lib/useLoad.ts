'use client';
import { useCallback, useEffect, useState } from 'react';

// Basit veri yükleme kancası: { data, error, loading, reload }
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // fn'in bağımlılıkları dışarıdan (deps) verilir; bu yüzden uyarı bilinçli kapatıldı
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  const run = useCallback(fn, deps);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await run());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [run]);

  useEffect(() => {
    // Sayfa açılınca veriyi getir (yükleme durumu bilinçli olarak burada güncellenir)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  return { data, error, loading, reload };
}
