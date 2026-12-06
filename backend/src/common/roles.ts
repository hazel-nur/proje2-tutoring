// Sistemdeki 4 rol. Tek yerde tutulur, her yerde buradan okunur.
export const ROLES = ['Öğrenci', 'Eğitmen', 'Veli', 'Admin'] as const;
export type Role = (typeof ROLES)[number];

// Kayıt olurken seçilebilen roller (Admin kendi kendine olunamaz)
export const REGISTER_ROLES = ['Öğrenci', 'Eğitmen', 'Veli'] as const;

// JWT içinden gelen kullanıcı bilgisi (req.user)
export interface JwtUser {
  sub: string;
  email: string;
  role: Role;
}
