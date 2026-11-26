// PUSH TOKEN İSKELETİ: izin ister, Expo push token'ını alır ve backend'e kaydeder.
// Gerçek bildirim gönderimi backend'de henüz yok (sadece token toplanıyor).
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { api } from './api';
import { readItem, removeItem, saveItem } from './storage';

const PUSH_KEY = 'tutoring_push_token';

export async function registerPushToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web' || !Device.isDevice) return null; // emülatör/web'de token yok

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return null;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);

    await api.post('/push-tokens', { token, platform: Platform.OS });
    await saveItem(PUSH_KEY, token);
    return token;
  } catch (e) {
    console.warn('Push token alınamadı:', e instanceof Error ? e.message : e);
    return null;
  }
}

export async function unregisterPushToken() {
  const token = await readItem(PUSH_KEY);
  if (!token) return;
  await api.delete('/push-tokens', { data: { token, platform: Platform.OS } });
  await removeItem(PUSH_KEY);
}
