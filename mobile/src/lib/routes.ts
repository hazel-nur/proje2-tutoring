import type { Href } from 'expo-router';
import type { Role } from './types';

// Her rolün açılış ekranı (rol bazlı sekme grupları)
export function homeFor(role: Role): Href {
  switch (role) {
    case 'Öğrenci':
      return '/(student)/tutors';
    case 'Eğitmen':
      return '/(tutor)/availability';
    case 'Veli':
      return '/(parent)/children';
    default:
      return '/admin-info';
  }
}
