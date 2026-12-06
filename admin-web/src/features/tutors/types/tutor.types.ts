export interface Tutor {
  id: string;
  bio: string;
  saatlikUcret: number;
  deneyimYili: number;
  onayli: boolean;
  ortalamaPuan: number | null;
  yorumSayisi: number;
  user: { ad: string; email: string };
  subjects: { id: string; ad: string }[];
}
