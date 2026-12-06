import { StorageService } from './storage.service';

describe('StorageService (opsiyonel)', () => {
  const eski = { ...process.env };
  afterEach(() => {
    process.env = { ...eski };
  });

  it('S3 env yoksa devre dışıdır', () => {
    delete process.env.S3_BUCKET;
    delete process.env.S3_ACCESS_KEY_ID;
    delete process.env.S3_SECRET_ACCESS_KEY;
    const s = new StorageService();
    expect(s.enabled).toBe(false);
    expect(s.status().enabled).toBe(false);
  });

  it('devre dışıyken presign 503 STORAGE_DISABLED verir', async () => {
    delete process.env.S3_BUCKET;
    await expect(new StorageService().presignUpload('u1', 'image/png')).rejects.toMatchObject({
      status: 503,
      response: { code: 'STORAGE_DISABLED' },
    });
  });

  it('env varsa presigned URL üretir (ağ çağrısı yapmadan)', async () => {
    process.env.S3_BUCKET = 'test';
    process.env.S3_ACCESS_KEY_ID = 'k';
    process.env.S3_SECRET_ACCESS_KEY = 's';
    process.env.S3_ENDPOINT = 'http://localhost:9000';
    process.env.S3_FORCE_PATH_STYLE = 'true';
    const s = new StorageService();
    expect(s.enabled).toBe(true);
    const r = await s.presignUpload('u1', 'image/png');
    expect(r.uploadUrl).toContain('localhost:9000');
    expect(r.key).toMatch(/^avatars\/u1\/.+\.png$/);
  });
});
