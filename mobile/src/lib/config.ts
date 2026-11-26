// EXPO_PUBLIC_ ile başlayan değişkenler derleme anında uygulamaya gömülür (.env dosyasından).
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
