import 'dotenv/config';

// Jest ortamında hız sınırı testleri kasmasın
process.env.AUTH_THROTTLE_LIMIT = '1000';
process.env.THROTTLE_LIMIT = '10000';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-access-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret';
