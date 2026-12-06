export type Role = 'Öğrenci' | 'Eğitmen' | 'Veli' | 'Admin';

export interface User {
  id: string;
  ad: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

export interface Subject {
  id: string;
  ad: string;
}

export interface Tutor {
  id: string;
  userId: string;
  bio: string;
  saatlikUcret: number;
  deneyimYili: number;
  onayli: boolean;
  fotoKey: string | null;
  ortalamaPuan: number | null;
  yorumSayisi: number;
  user: { id: string; ad: string; email: string };
  subjects: Subject[];
}

export interface Availability {
  id: string;
  baslangic: string;
  bitis: string;
  doluAraliklar?: { baslangic: string; bitis: string; durum: string }[];
}

export interface Booking {
  id: string;
  tutorId: string;
  studentId: string;
  baslangic: string;
  bitis: string;
  durum: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  notlar: string | null;
  studentPackageId: string | null;
  tutor: { id: string; saatlikUcret: number; user: { ad: string } };
  student: { id: string; user: { ad: string } };
  review: { id: string; puan: number } | null;
}

export interface PackageItem {
  id: string;
  ad: string;
  aciklama: string | null;
  dersSayisi: number;
  fiyat: number;
}

export interface StudentPackage {
  id: string;
  studentId: string;
  toplamDers: number;
  kalanDers: number;
  aktif: boolean;
  package: { id: string; ad: string; dersSayisi: number; fiyat: number };
  student: { id: string; user: { ad: string } };
}

export interface Payment {
  id: string;
  tutar: number;
  durum: 'pending' | 'paid' | 'failed' | 'refunded';
  referans: string | null;
  createdAt: string;
  studentPackage: { id: string; package: { ad: string } } | null;
  booking: { id: string; baslangic: string } | null;
}

export interface Review {
  id: string;
  puan: number;
  yorum: string | null;
  createdAt: string;
  author: { id: string; ad: string };
  tutor: { id: string; user: { ad: string } };
}

export interface StudentProfile {
  id: string;
  sinif: string | null;
  okul: string | null;
  veliKodu: string;
  user: { id: string; ad: string; email: string };
}
