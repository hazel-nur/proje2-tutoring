import { ConflictException, ForbiddenException } from '@nestjs/common';
import { PaymentsService, simulateCharge } from './payments.service';

describe('simulateCharge', () => {
  it('0000 ile biten kart reddedilir, diğerleri kabul edilir', () => {
    expect(simulateCharge('4000000000000000')).toBe('failed');
    expect(simulateCharge('4242424242424242')).toBe('paid');
    expect(simulateCharge(undefined)).toBe('paid');
  });
});

describe('PaymentsService.pay', () => {
  const user = { sub: 'u1', email: 'e', role: 'Öğrenci' as const };
  const kur = () => {
    const repo = {
      findStudentPackage: jest.fn().mockResolvedValue({ id: 'sp1', studentId: 's1', aktif: false, package: { fiyat: 1500 } }),
      findBooking: jest.fn(),
      hasPaid: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockImplementation(async (d) => ({ id: 'pay1', ...d })),
    };
    const students = { accessibleStudentIds: jest.fn().mockResolvedValue(['s1']) };
    return { repo, students, service: new PaymentsService(repo as any, students as any) };
  };

  it('paket ödemesi başarılı: tutar paket fiyatı', async () => {
    const { service, repo } = kur();
    const odeme = await service.pay(user, { studentPackageId: 'sp1', kartNo: '4242424242424242' });
    expect(odeme.durum).toBe('paid');
    expect(repo.create).toHaveBeenCalledWith(expect.objectContaining({ tutar: 1500, durum: 'paid', studentPackageId: 'sp1' }));
  });

  it('reddedilen kartta 402 PAYMENT_FAILED, kayıt yine de yazılır', async () => {
    const { service, repo } = kur();
    await expect(service.pay(user, { studentPackageId: 'sp1', kartNo: '4000000000000000' })).rejects.toMatchObject({
      status: 402,
      response: { code: 'PAYMENT_FAILED' },
    });
    expect(repo.create).toHaveBeenCalledWith(expect.objectContaining({ durum: 'failed' }));
  });

  it('zaten aktif paket tekrar ödenemez', async () => {
    const { service, repo } = kur();
    repo.findStudentPackage.mockResolvedValue({ id: 'sp1', studentId: 's1', aktif: true, package: { fiyat: 1 } });
    await expect(service.pay(user, { studentPackageId: 'sp1' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('başkasının paketi ödenemez', async () => {
    const { service, students } = kur();
    students.accessibleStudentIds.mockResolvedValue(['baska']);
    await expect(service.pay(user, { studentPackageId: 'sp1' })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('paket ve randevu birlikte ya da hiçbiri verilemez', async () => {
    const { service } = kur();
    await expect(service.pay(user, {})).rejects.toMatchObject({ response: { code: 'INVALID_PAYMENT_TARGET' } });
    await expect(service.pay(user, { studentPackageId: 'a', bookingId: 'b' })).rejects.toMatchObject({
      response: { code: 'INVALID_PAYMENT_TARGET' },
    });
  });

  it('randevu ödemesinde tutar saatlik ücret x süre', async () => {
    const { service, repo } = kur();
    repo.findBooking.mockResolvedValue({
      id: 'b1', studentId: 's1', durum: 'confirmed', studentPackageId: null,
      baslangic: new Date('2030-01-01T10:00:00Z'), bitis: new Date('2030-01-01T11:30:00Z'),
      tutor: { saatlikUcret: 300 },
    });
    await service.pay(user, { bookingId: 'b1' });
    expect(repo.create).toHaveBeenCalledWith(expect.objectContaining({ tutar: 450 }));
  });
});
