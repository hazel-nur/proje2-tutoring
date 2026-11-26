// Zaman aralığı yardımcıları (randevu / müsaitlik çakışma kontrolü için)

// [aBas, aBit) ile [bBas, bBit) aralıkları kesişiyor mu?
// Uç uca eklenen aralıklar (biri 10:00'da biter, diğeri 10:00'da başlar) ÇAKIŞMAZ.
export function overlaps(
  aBas: Date,
  aBit: Date,
  bBas: Date,
  bBit: Date,
): boolean {
  return aBas < bBit && bBas < aBit;
}

// outer aralığı inner aralığını tamamen kapsıyor mu?
export function contains(
  outerBas: Date,
  outerBit: Date,
  innerBas: Date,
  innerBit: Date,
): boolean {
  return outerBas <= innerBas && innerBit <= outerBit;
}

export function minutesBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 60000);
}
