import { contains, minutesBetween, overlaps } from './time.util';

const t = (s: string) => new Date(`2030-01-01T${s}:00Z`);

describe('time.util', () => {
  describe('overlaps', () => {
    it('kesişen aralıklar çakışır', () => {
      expect(overlaps(t('10:00'), t('11:00'), t('10:30'), t('11:30'))).toBe(true);
    });
    it('içinde kalan aralık çakışır', () => {
      expect(overlaps(t('10:00'), t('12:00'), t('10:30'), t('11:00'))).toBe(true);
    });
    it('aynı aralık çakışır', () => {
      expect(overlaps(t('10:00'), t('11:00'), t('10:00'), t('11:00'))).toBe(true);
    });
    it('uç uca (10-11 ve 11-12) çakışmaz', () => {
      expect(overlaps(t('10:00'), t('11:00'), t('11:00'), t('12:00'))).toBe(false);
      expect(overlaps(t('11:00'), t('12:00'), t('10:00'), t('11:00'))).toBe(false);
    });
    it('ayrık aralıklar çakışmaz', () => {
      expect(overlaps(t('08:00'), t('09:00'), t('10:00'), t('11:00'))).toBe(false);
    });
  });

  describe('contains', () => {
    it('müsaitlik randevuyu tamamen kapsıyorsa true', () => {
      expect(contains(t('09:00'), t('13:00'), t('10:00'), t('11:00'))).toBe(true);
      expect(contains(t('10:00'), t('11:00'), t('10:00'), t('11:00'))).toBe(true);
    });
    it('taşan randevu için false', () => {
      expect(contains(t('09:00'), t('13:00'), t('12:30'), t('13:30'))).toBe(false);
      expect(contains(t('09:00'), t('13:00'), t('08:30'), t('09:30'))).toBe(false);
    });
  });

  it('minutesBetween dakika döner', () => {
    expect(minutesBetween(t('10:00'), t('11:30'))).toBe(90);
  });
});
