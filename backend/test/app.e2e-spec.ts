import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';
import { PrismaService } from '../src/shared/prisma.service';

// E2E duman testi: gerçek veritabanı, gerçek HTTP. Kendi test verisini üretir ve siler.
describe('Tutoring API (e2e smoke)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const suffix = Date.now();
  const adminEmail = `e2e-admin-${suffix}@test.com`;
  const ogrEmail = `e2e-ogr-${suffix}@test.com`;
  let adminToken: string;
  let ogrToken: string;
  let ogrRefresh: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: {
        ad: 'E2E Admin',
        email: adminEmail,
        role: 'Admin',
        sifreHash: await bcrypt.hash('Test1234!', 4),
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [adminEmail, ogrEmail] } } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET / sağlık kontrolü', async () => {
    const r = await http().get('/').expect(200);
    expect(r.body.status).toBe('ok');
  });

  it('olmayan yol 404 ve { error, code } biçimi', async () => {
    const r = await http().get('/yok-boyle-bir-yol').expect(404);
    expect(r.body.code).toBe('NOT_FOUND');
  });

  it('hata biçimi { error, code }', async () => {
    const r = await http().post('/auth/login').send({ email: 'yok@x.com', sifre: 'a' }).expect(401);
    expect(r.body).toEqual({ error: 'Email veya şifre hatalı.', code: 'UNAUTHORIZED' });
  });

  it('doğrulama: whitelist + VALIDATION_ERROR', async () => {
    const r = await http().post('/auth/register').send({ ad: 'A', email: 'gecersiz', sifre: '1', role: 'Admin' }).expect(400);
    expect(r.body.code).toBe('VALIDATION_ERROR');
    expect(typeof r.body.error).toBe('string');
  });

  it('register -> token çifti + öğrenci profili otomatik', async () => {
    const r = await http()
      .post('/auth/register')
      .send({ ad: 'E2E Öğrenci', email: ogrEmail, sifre: '123456', role: 'Öğrenci' })
      .expect(201);
    expect(r.body.accessToken).toBeDefined();
    expect(r.body.user.sifreHash).toBeUndefined();
    ogrToken = r.body.accessToken;
    ogrRefresh = r.body.refreshToken;
    const p = await http().get('/student-profiles/me').set('Authorization', `Bearer ${ogrToken}`).expect(200);
    expect(p.body.veliKodu).toBeTruthy();
  });

  it('refresh rotation + logout', async () => {
    const r = await http().post('/auth/refresh').send({ refreshToken: ogrRefresh }).expect(200);
    expect(r.body.refreshToken).not.toBe(ogrRefresh);
    await http().post('/auth/refresh').send({ refreshToken: ogrRefresh }).expect(401); // eski token
    const login = await http().post('/auth/login').send({ email: ogrEmail, sifre: '123456' }).expect(200);
    ogrToken = login.body.accessToken;
    await http().post('/auth/logout').set('Authorization', `Bearer ${ogrToken}`).expect(200);
    await http().post('/auth/refresh').send({ refreshToken: login.body.refreshToken }).expect(401);
    const again = await http().post('/auth/login').send({ email: ogrEmail, sifre: '123456' }).expect(200);
    ogrToken = again.body.accessToken;
  });

  it('RBAC: tokensız 401, Öğrenci /users 403, Admin 200', async () => {
    await http().get('/users').expect(401);
    await http().get('/users').set('Authorization', `Bearer ${ogrToken}`).expect(403);
    const login = await http().post('/auth/login').send({ email: adminEmail, sifre: 'Test1234!' }).expect(200);
    adminToken = login.body.accessToken;
    const r = await http().get('/users').set('Authorization', `Bearer ${adminToken}`).expect(200);
    expect(Array.isArray(r.body)).toBe(true);
    expect(r.body[0].sifreHash).toBeUndefined();
  });

  it('soft delete -> /deleted -> restore -> hard delete (subjects)', async () => {
    const auth = { Authorization: `Bearer ${adminToken}` };
    const c = await http().post('/subjects').set(auth).send({ ad: `E2E Ders ${suffix}` }).expect(201);
    const id = c.body.id;
    await http().delete(`/subjects/${id}`).set(auth).expect(200);
    const silinenler = await http().get('/subjects/deleted').set(auth).expect(200);
    expect(silinenler.body.some((s: any) => s.id === id)).toBe(true);
    await http().get(`/subjects/${id}`).set(auth).expect(404);
    await http().patch(`/subjects/${id}/restore`).set(auth).expect(200);
    await http().get(`/subjects/${id}`).set(auth).expect(200);
    await http().delete(`/subjects/${id}`).set(auth).expect(200);
    await http().delete(`/subjects/${id}/hard`).set(auth).expect(200);
    await http().patch(`/subjects/${id}/restore`).set(auth).expect(404);
  });

  it('Öğrenci hard delete yapamaz', async () => {
    await http().delete('/subjects/herhangi/hard').set('Authorization', `Bearer ${ogrToken}`).expect(403);
  });

  it('storage devre dışıyken 503 STORAGE_DISABLED', async () => {
    delete process.env.S3_BUCKET;
    const r = await http()
      .post('/storage/presign-upload')
      .set('Authorization', `Bearer ${ogrToken}`)
      .send({ contentType: 'image/png' })
      .expect(503);
    expect(r.body.code).toBe('STORAGE_DISABLED');
  });
});
