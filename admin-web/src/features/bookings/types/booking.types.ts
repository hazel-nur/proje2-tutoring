export interface Booking {
  id: string;
  baslangic: string;
  bitis: string;
  durum: string;
  notlar: string | null;
  studentPackageId: string | null;
  tutor: { user: { ad: string } };
  student: { user: { ad: string } };
}
