import { Logger } from '@nestjs/common';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { AllExceptionsFilter } from './http-exception.filter';

function calistir(hata: unknown) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = { switchToHttp: () => ({ getResponse: () => ({ status }) }) } as any;
  new AllExceptionsFilter().catch(hata, host);
  return { status: status.mock.calls[0][0], body: json.mock.calls[0][0] };
}

describe('AllExceptionsFilter', () => {
  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('HttpException -> { error, code }', () => {
    const r = calistir(new NotFoundException('Bulunamadı.'));
    expect(r).toEqual({ status: 404, body: { error: 'Bulunamadı.', code: 'NOT_FOUND' } });
  });
  it('özel kod taşıyan hata kodunu korur', () => {
    const r = calistir(new ConflictException({ message: 'Dolu', code: 'BOOKING_OVERLAP' }));
    expect(r.body).toEqual({ error: 'Dolu', code: 'BOOKING_OVERLAP' });
  });
  it('doğrulama hataları tek string olur', () => {
    const r = calistir(new BadRequestException({ message: ['a', 'b'], code: 'VALIDATION_ERROR' }));
    expect(r.body).toEqual({ error: 'a; b', code: 'VALIDATION_ERROR' });
  });
  it('Prisma P2002 -> 409 UNIQUE_VIOLATION', () => {
    const r = calistir({ code: 'P2002' });
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('UNIQUE_VIOLATION');
  });
  it('Prisma P2025 -> 404', () => {
    expect(calistir({ code: 'P2025' }).status).toBe(404);
  });
  it('bilinmeyen hata -> 500 ve iç detay sızmaz', () => {
    const r = calistir(new Error('gizli sql detayı'));
    expect(r.status).toBe(500);
    expect(r.body).toEqual({ error: 'Beklenmeyen bir hata oluştu.', code: 'INTERNAL_ERROR' });
  });
});
