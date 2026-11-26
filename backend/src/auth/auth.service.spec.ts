import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService, hashToken } from './auth.service';

function kur() {
  const users: Record<string, any> = {};
  const repo = {
    findByEmail: jest.fn(async (email: string) => Object.values(users).find((u) => u.email === email) ?? null),
    findById: jest.fn(async (id: string) => users[id] ?? null),
    create: jest.fn(async (d: any) => {
      const u = { id: 'u' + (Object.keys(users).length + 1), refreshTokenHash: null, deletedAt: null, ...d };
      users[u.id] = u;
      return u;
    }),
    setRefreshTokenHash: jest.fn(async (id: string, h: string | null) => {
      users[id].refreshTokenHash = h;
    }),
  };
  const service = new AuthService(repo as any, new JwtService({}));
  return { users, repo, service };
}

describe('AuthService', () => {
  it('register: şifreyi bcrypt ile hash\'ler, token çifti döner, hash\'leri sızdırmaz', async () => {
    const { service, repo } = kur();
    const r = await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    const kaydedilen = repo.create.mock.calls[0][0];
    expect(kaydedilen.sifreHash).not.toBe('123456');
    expect(await bcrypt.compare('123456', kaydedilen.sifreHash)).toBe(true);
    expect(r.accessToken).toBeTruthy();
    expect(r.refreshToken).toBeTruthy();
    expect(r.user).not.toHaveProperty('sifreHash');
    expect(r.user).not.toHaveProperty('refreshTokenHash');
  });

  it('register: aynı email için 409', async () => {
    const { service } = kur();
    await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    await expect(
      service.register({ ad: 'B', email: 'a@t.com', sifre: '123456', role: 'Veli' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('login: doğru şifreyle token döner ve refresh hash\'i saklanır', async () => {
    const { service, users } = kur();
    await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    const r = await service.login({ email: 'a@t.com', sifre: '123456' });
    expect(users['u1'].refreshTokenHash).toBe(hashToken(r.refreshToken));
  });

  it('login: yanlış şifre ve olmayan kullanıcı aynı 401 mesajını verir', async () => {
    const { service } = kur();
    await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    await expect(service.login({ email: 'a@t.com', sifre: 'yanlis' })).rejects.toThrow('Email veya şifre hatalı.');
    await expect(service.login({ email: 'yok@t.com', sifre: '123456' })).rejects.toThrow('Email veya şifre hatalı.');
  });

  it('login: soft delete edilmiş kullanıcı giriş yapamaz', async () => {
    const { service, users } = kur();
    await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    users['u1'].deletedAt = new Date();
    await expect(service.login({ email: 'a@t.com', sifre: '123456' })).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refresh: rotation - yeni çift verilir, eski refresh token artık geçersiz', async () => {
    const { service } = kur();
    const ilk = await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    const ikinci = await service.refresh(ilk.refreshToken);
    expect(ikinci.refreshToken).not.toBe(ilk.refreshToken);
    await expect(service.refresh(ilk.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refresh: eski token tekrar kullanılırsa oturum tamamen kapanır (reuse tespiti)', async () => {
    const { service, users } = kur();
    const ilk = await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    const ikinci = await service.refresh(ilk.refreshToken);
    await expect(service.refresh(ilk.refreshToken)).rejects.toThrow();
    expect(users['u1'].refreshTokenHash).toBeNull();
    await expect(service.refresh(ikinci.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refresh: bozuk token 401', async () => {
    const { service } = kur();
    await expect(service.refresh('bozuk.token.degeri')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refresh: access token refresh olarak kabul edilmez (farklı secret)', async () => {
    const { service } = kur();
    const r = await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    await expect(service.refresh(r.accessToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('logout: refresh hash temizlenir, sonra refresh çalışmaz', async () => {
    const { service, users } = kur();
    const r = await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    await service.logout('u1');
    expect(users['u1'].refreshTokenHash).toBeNull();
    await expect(service.refresh(r.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('access token 15 dakika, refresh token 7 gün ömürlü', async () => {
    const { service } = kur();
    const jwt = new JwtService({});
    const r = await service.register({ ad: 'A', email: 'a@t.com', sifre: '123456', role: 'Öğrenci' });
    const a: any = jwt.decode(r.accessToken);
    const f: any = jwt.decode(r.refreshToken);
    expect(a.exp - a.iat).toBe(15 * 60);
    expect(f.exp - f.iat).toBe(7 * 24 * 3600);
    expect(a.role).toBe('Öğrenci');
  });
});
