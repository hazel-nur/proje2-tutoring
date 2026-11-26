// Token ayarları. Secret'lar .env'den ÇAĞRI anında okunur (dotenv yüklendikten sonra).
export const ACCESS_TTL_SECONDS = 15 * 60; // access token: 15 dakika
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // refresh token: 7 gün

export function accessSecret(): string {
  return process.env.JWT_SECRET || 'dev-access-secret';
}

export function refreshSecret(): string {
  return process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret';
}
