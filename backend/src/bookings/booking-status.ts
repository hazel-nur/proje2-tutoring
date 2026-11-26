// Randevu durum akışı:
//   pending ──► confirmed ──► completed
//      └──────────┴────────► cancelled
export const BOOKING_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function canTransition(from: string, to: string): boolean {
  return (TRANSITIONS[from as BookingStatus] ?? []).includes(to as BookingStatus);
}

// Takvimde yer tutan durumlar (iptal edilenler yer tutmaz)
export const SLOT_HOLDING: BookingStatus[] = ['pending', 'confirmed', 'completed'];
