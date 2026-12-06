import { canConsumeLesson, consumeLesson, refundLesson } from './student-package.rules';

describe('ders paketi kalanDers kuralları', () => {
  const paket = (kalanDers: number, aktif = true) => ({ aktif, kalanDers, toplamDers: 10 });

  it('aktif ve hakkı olan paketten ders kullanılabilir', () => {
    expect(canConsumeLesson(paket(3))).toBe(true);
  });

  it('kalanDers 0 ise kullanılamaz', () => {
    expect(canConsumeLesson(paket(0))).toBe(false);
  });

  it('ödenmemiş (aktif olmayan) paket kullanılamaz', () => {
    expect(canConsumeLesson(paket(5, false))).toBe(false);
  });

  it('ders kullanılınca kalanDers 1 azalır', () => {
    expect(consumeLesson(paket(10))).toBe(9);
    expect(consumeLesson(paket(1))).toBe(0);
  });

  it('hak yokken tüketmek hata verir', () => {
    expect(() => consumeLesson(paket(0))).toThrow();
  });

  it('iade kalanDers değerini 1 artırır ama toplamı geçmez', () => {
    expect(refundLesson(paket(4))).toBe(5);
    expect(refundLesson(paket(10))).toBe(10);
  });

  it('10 dersin hepsi kullanılınca paket tükenir', () => {
    let sp = paket(10);
    for (let i = 0; i < 10; i++) sp = { ...sp, kalanDers: consumeLesson(sp) };
    expect(sp.kalanDers).toBe(0);
    expect(canConsumeLesson(sp)).toBe(false);
  });
});
