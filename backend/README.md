# Tutoring API (backend)

Kurulum, API listesi, rol matrisi ve testler için kök dizindeki [`../README.md`](../README.md) dosyasına bakın.

Kısa komutlar:

```bash
cp .env.example .env
npm ci && npx prisma generate && npx prisma migrate deploy && npm run seed
npm run build && npm run start:prod      # Swagger: /api
npm test                                  # birim testleri
npm run test:e2e                          # e2e (gerçek DB)
bash scripts/smoke.sh                     # curl akış testi
```
