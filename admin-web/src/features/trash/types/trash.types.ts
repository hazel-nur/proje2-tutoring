// Silinenler sayfasındaki kaynak türü
export interface Varlik {
  yol: string;
  ad: string;
  baslik: (r: any) => string;
  alt: (r: any) => string;
}
