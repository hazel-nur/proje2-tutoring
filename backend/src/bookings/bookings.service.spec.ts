import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import type { JwtUser } from '../common/roles';

const GELECEK = (saat: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 10);
  d.setUTCHours(saat, 0, 0, 0);
  return d;
};

const ogrenciUser: JwtUser = { sub: 'u-ogr', email: 'o@t.com', role: 'Öğrenci' };
const egitmenUser: JwtUser = { sub: 'u-egt', email: 'e@t.com', role: 'Eğitmen' };
const adminUser: JwtUser = { sub: 'u-adm', email: 'a@t.com', role: 'Admin' };

function kur() {
  const repo = {
    findCoveringAvailability: jest.fn().mockResolvedValue({ id: 'av1' }),
    findTutorOverlap: jest.fn().mockResolvedValue(null),
    findStudentOverlap: jest.fn().mockResolvedValue(null),
    findStudentPackage: jest.fn(),
    createLocked: jest.fn().mockImplementation(async (d) => ({ id: 'b1', ...d })),
    findActiveById: jest.fn(),
    updateStatus: jest.fn().mockImplementation(async (id, durum) => ({ id, durum })),
  };
  const tutors = { requireBookable: jest.fn().mockResolvedValue({ id: 't1' }) };
  const students = {
    resolveForActor: jest.fn().mockResolvedValue({ id: 's1' }),
    accessibleStudentIds: jest.fn().mockResolvedValue(['s1']),
  };
  const service = new BookingsService(repo as any, tutors as any, students as any);
  return { repo, tutors, students, service };
}

const dto = (bas: Date, bit: Date, extra = {}) => ({
  tutorId: 't1',
  baslangic: bas.toISOString(),
  bitis: bit.toISOString(),
  ...extra,
});

describe('BookingsService.create', () => {
  it('müsaitlik içinde, çakışma yoksa randevu oluşturur', async () => {
    const { service, repo } = kur();
    const sonuc = await service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11)));
    expect(sonuc.id).toBe('b1');
    expect(repo.createLocked).toHaveBeenCalledWith(
      expect.objectContaining({ tutorId: 't1', studentId: 's1' }),
    );
  });

  it('müsaitlik dışındaysa OUTSIDE_AVAILABILITY ile reddeder', async () => {
    const { service, repo } = kur();
    repo.findCoveringAvailability.mockResolvedValue(null);
    await expect(service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11)))).rejects.toMatchObject({
      response: { code: 'OUTSIDE_AVAILABILITY' },
    });
    expect(repo.createLocked).not.toHaveBeenCalled();
  });

  it('eğitmenin başka randevusuyla çakışırsa BOOKING_OVERLAP ile reddeder', async () => {
    const { service, repo } = kur();
    repo.findTutorOverlap.mockResolvedValue({ id: 'diger' });
    const p = service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11)));
    await expect(p).rejects.toBeInstanceOf(ConflictException);
    await expect(p).rejects.toMatchObject({ response: { code: 'BOOKING_OVERLAP' } });
    expect(repo.createLocked).not.toHaveBeenCalled();
  });

  it('öğrencinin kendi çakışan randevusunu reddeder', async () => {
    const { service, repo } = kur();
    repo.findStudentOverlap.mockResolvedValue({ id: 'x' });
    await expect(service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11)))).rejects.toMatchObject({
      response: { code: 'STUDENT_BOOKING_OVERLAP' },
    });
  });

  it('geçmiş zamanı reddeder', async () => {
    const { service } = kur();
    const gecmis = new Date(Date.now() - 3 * 3600_000);
    const biraz = new Date(Date.now() - 2 * 3600_000);
    await expect(service.create(ogrenciUser, dto(gecmis, biraz))).rejects.toBeInstanceOf(BadRequestException);
  });

  it('süre 30 dakikadan kısa veya 3 saatten uzunsa reddeder', async () => {
    const { service } = kur();
    const b = GELECEK(10);
    await expect(service.create(ogrenciUser, dto(b, new Date(b.getTime() + 15 * 60000)))).rejects.toMatchObject({
      response: { code: 'INVALID_RANGE' },
    });
    await expect(service.create(ogrenciUser, dto(b, new Date(b.getTime() + 4 * 3600_000)))).rejects.toMatchObject({
      response: { code: 'INVALID_RANGE' },
    });
  });

  it('onaysız eğitmen (requireBookable hatası) randevu almayı engeller', async () => {
    const { service, tutors, repo } = kur();
    tutors.requireBookable.mockRejectedValue(new ConflictException('onaysız'));
    await expect(service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11)))).rejects.toBeInstanceOf(ConflictException);
    expect(repo.createLocked).not.toHaveBeenCalled();
  });

  describe('ders paketi ile randevu', () => {
    it('hakkı varsa studentPackageId ile oluşturur', async () => {
      const { service, repo } = kur();
      repo.findStudentPackage.mockResolvedValue({ id: 'sp1', studentId: 's1', aktif: true, kalanDers: 3, toplamDers: 5 });
      await service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11), { studentPackageId: 'sp1' }));
      expect(repo.createLocked).toHaveBeenCalledWith(expect.objectContaining({ studentPackageId: 'sp1' }));
    });

    it('kalanDers 0 ise NO_PACKAGE_LESSONS ile reddeder', async () => {
      const { service, repo } = kur();
      repo.findStudentPackage.mockResolvedValue({ id: 'sp1', studentId: 's1', aktif: true, kalanDers: 0, toplamDers: 5 });
      await expect(
        service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11), { studentPackageId: 'sp1' })),
      ).rejects.toMatchObject({ response: { code: 'NO_PACKAGE_LESSONS' } });
      expect(repo.createLocked).not.toHaveBeenCalled();
    });

    it('ödenmemiş (aktif olmayan) paketi reddeder', async () => {
      const { service, repo } = kur();
      repo.findStudentPackage.mockResolvedValue({ id: 'sp1', studentId: 's1', aktif: false, kalanDers: 5, toplamDers: 5 });
      await expect(
        service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11), { studentPackageId: 'sp1' })),
      ).rejects.toMatchObject({ response: { code: 'NO_PACKAGE_LESSONS' } });
    });

    it('başkasının paketini kullandırmaz', async () => {
      const { service, repo } = kur();
      repo.findStudentPackage.mockResolvedValue({ id: 'sp1', studentId: 'baska', aktif: true, kalanDers: 5, toplamDers: 5 });
      await expect(
        service.create(ogrenciUser, dto(GELECEK(10), GELECEK(11), { studentPackageId: 'sp1' })),
      ).rejects.toThrow();
    });
  });
});

describe('BookingsService.updateStatus', () => {
  const randevu = (extra = {}) => ({
    id: 'b1',
    durum: 'pending',
    baslangic: GELECEK(10),
    bitis: GELECEK(11),
    studentPackageId: null,
    tutor: { userId: 'u-egt' },
    student: { userId: 'u-ogr', parentId: null },
    ...extra,
  });

  it('eğitmen pending randevuyu onaylar', async () => {
    const { service, repo } = kur();
    repo.findActiveById.mockResolvedValue(randevu());
    const r = await service.updateStatus('b1', 'confirmed', egitmenUser);
    expect(r.durum).toBe('confirmed');
  });

  it('öğrenci randevuyu onaylayamaz', async () => {
    const { service, repo } = kur();
    repo.findActiveById.mockResolvedValue(randevu());
    await expect(service.updateStatus('b1', 'confirmed', ogrenciUser)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('başka eğitmen randevuya erişemez', async () => {
    const { service, repo } = kur();
    repo.findActiveById.mockResolvedValue(randevu());
    await expect(
      service.updateStatus('b1', 'confirmed', { sub: 'baska', email: 'x', role: 'Eğitmen' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('pending doğrudan completed olamaz', async () => {
    const { service, repo } = kur();
    repo.findActiveById.mockResolvedValue(randevu());
    await expect(service.updateStatus('b1', 'completed', adminUser)).rejects.toMatchObject({
      response: { code: 'INVALID_TRANSITION' },
    });
  });

  it('başlamamış ders eğitmen tarafından tamamlanamaz, Admin tamamlayabilir', async () => {
    const { service, repo } = kur();
    repo.findActiveById.mockResolvedValue(randevu({ durum: 'confirmed' }));
    await expect(service.updateStatus('b1', 'completed', egitmenUser)).rejects.toMatchObject({
      response: { code: 'TOO_EARLY' },
    });
    await expect(service.updateStatus('b1', 'completed', adminUser)).resolves.toMatchObject({ durum: 'completed' });
  });

  it('paketli randevu iptalinde paket id repoya iade için iletilir', async () => {
    const { service, repo } = kur();
    repo.findActiveById.mockResolvedValue(randevu({ studentPackageId: 'sp1' }));
    await service.updateStatus('b1', 'cancelled', ogrenciUser);
    expect(repo.updateStatus).toHaveBeenCalledWith('b1', 'cancelled', 'sp1');
  });

  it('başlamış randevu öğrenci tarafından iptal edilemez', async () => {
    const { service, repo } = kur();
    repo.findActiveById.mockResolvedValue(
      randevu({ durum: 'confirmed', baslangic: new Date(Date.now() - 60000) }),
    );
    await expect(service.updateStatus('b1', 'cancelled', ogrenciUser)).rejects.toMatchObject({
      response: { code: 'ALREADY_STARTED' },
    });
  });
});
