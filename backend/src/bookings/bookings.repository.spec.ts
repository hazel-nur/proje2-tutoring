import { ConflictException } from '@nestjs/common';
import { BookingsRepository } from './bookings.repository';

// $transaction'ı taklit eden sahte Prisma: callback'e sahte tx verir
function kur(opts: { cakisan?: unknown; guncellenenSatir?: number }) {
  const tx = {
    $executeRaw: jest
      .fn()
      // 1. çağrı: advisory lock, 2. çağrı: paket düşürme
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(opts.guncellenenSatir ?? 1),
    booking: {
      findFirst: jest.fn().mockResolvedValue(opts.cakisan ?? null),
      create: jest.fn().mockImplementation(async ({ data }) => ({ id: 'b1', ...data })),
    },
  };
  const prisma = { $transaction: jest.fn((cb) => cb(tx)) };
  return { tx, repo: new BookingsRepository(prisma as any) };
}

const veri = {
  tutorId: 't1',
  studentId: 's1',
  baslangic: new Date('2030-01-01T10:00:00Z'),
  bitis: new Date('2030-01-01T11:00:00Z'),
};

describe('BookingsRepository.createLocked', () => {
  it('kilit alır, çakışma yoksa randevuyu yazar', async () => {
    const { repo, tx } = kur({});
    const r = await repo.createLocked(veri);
    expect(r.id).toBe('b1');
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1); // sadece kilit (paket yok)
    expect(tx.booking.create).toHaveBeenCalled();
  });

  it('kilit sonrası çakışma bulunursa 409 BOOKING_OVERLAP (yarış durumu koruması)', async () => {
    const { repo, tx } = kur({ cakisan: { id: 'diger' } });
    await expect(repo.createLocked(veri)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('paketli randevuda kalanDers atomik azaltılır ve randevu yazılır', async () => {
    const { repo, tx } = kur({ guncellenenSatir: 1 });
    await repo.createLocked({ ...veri, studentPackageId: 'sp1' });
    expect(tx.$executeRaw).toHaveBeenCalledTimes(2); // kilit + paket güncelleme
    expect(tx.booking.create).toHaveBeenCalled();
  });

  it('hak kalmadıysa (0 satır güncellendi) randevu YAZILMAZ', async () => {
    const { repo, tx } = kur({ guncellenenSatir: 0 });
    await expect(repo.createLocked({ ...veri, studentPackageId: 'sp1' })).rejects.toMatchObject({
      response: { code: 'NO_PACKAGE_LESSONS' },
    });
    expect(tx.booking.create).not.toHaveBeenCalled();
  });
});

describe('BookingsRepository.updateStatus', () => {
  it('iptalde paketli randevunun ders hakkı iade edilir', async () => {
    const tx = { $executeRaw: jest.fn().mockResolvedValue(1), booking: { update: jest.fn().mockResolvedValue({ id: 'b1' }) } };
    const repo = new BookingsRepository({ $transaction: (cb: any) => cb(tx) } as any);
    await repo.updateStatus('b1', 'cancelled', 'sp1');
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1);
  });

  it('iptal dışındaki durumlarda iade yapılmaz', async () => {
    const tx = { $executeRaw: jest.fn(), booking: { update: jest.fn().mockResolvedValue({ id: 'b1' }) } };
    const repo = new BookingsRepository({ $transaction: (cb: any) => cb(tx) } as any);
    await repo.updateStatus('b1', 'confirmed', 'sp1');
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });
});
