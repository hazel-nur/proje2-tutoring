import { NotFoundException } from '@nestjs/common';
import { PackagesService } from './packages.service';

describe('PackagesService.purchase', () => {
  const kur = () => {
    const repo = {
      findActiveById: jest.fn().mockResolvedValue({ id: 'p1', dersSayisi: 10, fiyat: 2800 }),
      createStudentPackage: jest.fn().mockImplementation(async (d) => ({ id: 'sp1', ...d, kalanDers: d.toplamDers, aktif: false })),
    };
    const students = { resolveForActor: jest.fn().mockResolvedValue({ id: 's1' }) };
    return { repo, students, service: new PackagesService(repo as any, students as any) };
  };

  it('satın alınca toplamDers = dersSayisi olur, paket ödeme bekler', async () => {
    const { service, repo } = kur();
    const sp = await service.purchase('p1', { sub: 'u', email: 'e', role: 'Öğrenci' });
    expect(repo.createStudentPackage).toHaveBeenCalledWith({ studentId: 's1', packageId: 'p1', toplamDers: 10 });
    expect(sp.kalanDers).toBe(10);
    expect(sp.aktif).toBe(false);
  });

  it('olmayan paket için 404', async () => {
    const { service, repo } = kur();
    repo.findActiveById.mockResolvedValue(null);
    await expect(service.purchase('yok', { sub: 'u', email: 'e', role: 'Öğrenci' })).rejects.toBeInstanceOf(NotFoundException);
  });
});
