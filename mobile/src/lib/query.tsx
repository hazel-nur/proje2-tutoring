// OFFLINE CACHE: React Query önbelleği AsyncStorage'a yazılır. Uygulama internetsiz açılınca
// en son çekilen liste/ekranlar önbellekten gösterilir; bağlantı gelince otomatik yenilenir.
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, onlineManager } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { ReactNode } from 'react';

const GUN = 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: GUN, // persist için gcTime >= maxAge olmalı
      retry: 1,
      networkMode: 'offlineFirst',
    },
  },
});

// Ağ durumunu React Query'ye bildir
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((s) => setOnline(!!s.isConnected && s.isInternetReachable !== false)),
);

const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'tutoring-query-cache' });

export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: GUN }}>
      {children}
    </PersistQueryClientProvider>
  );
}

// Çıkışta önceki kullanıcının verisi bir sonrakine sızmasın
export async function clearCache() {
  queryClient.clear();
  await AsyncStorage.removeItem('tutoring-query-cache');
}
