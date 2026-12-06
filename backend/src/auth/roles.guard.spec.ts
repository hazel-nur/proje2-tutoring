import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

const ctx = (user: any) =>
  ({
    getHandler: () => 'h',
    getClass: () => 'c',
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as any;

describe('RolesGuard', () => {
  const kur = (roller?: string[]) => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(roller) } as unknown as Reflector;
    return new RolesGuard(reflector);
  };

  it('rol şartı yoksa geçer', () => {
    expect(kur(undefined).canActivate(ctx({ role: 'Öğrenci' }))).toBe(true);
  });
  it('rol uyuyorsa geçer', () => {
    expect(kur(['Admin']).canActivate(ctx({ role: 'Admin' }))).toBe(true);
  });
  it('rol uymuyorsa 403', () => {
    expect(() => kur(['Admin']).canActivate(ctx({ role: 'Öğrenci' }))).toThrow(ForbiddenException);
  });
  it('kullanıcı yoksa 403', () => {
    expect(() => kur(['Admin']).canActivate(ctx(undefined))).toThrow(ForbiddenException);
  });
});
