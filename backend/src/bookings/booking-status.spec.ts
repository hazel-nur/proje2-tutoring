import { canTransition } from './booking-status';

describe('booking-status akışı', () => {
  it.each([
    ['pending', 'confirmed'],
    ['pending', 'cancelled'],
    ['confirmed', 'completed'],
    ['confirmed', 'cancelled'],
  ])('%s -> %s geçerli', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each([
    ['pending', 'completed'],
    ['pending', 'pending'],
    ['confirmed', 'pending'],
    ['completed', 'cancelled'],
    ['completed', 'confirmed'],
    ['cancelled', 'confirmed'],
    ['cancelled', 'pending'],
    ['bilinmeyen', 'confirmed'],
  ])('%s -> %s geçersiz', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });
});
