import { del, get, patch } from '@/lib/api';

// Soft delete ile silinenler: GET /x/deleted, geri al: PATCH /x/:id/restore, kalıcı sil: DELETE /x/:id/hard (sadece Admin)
export const trashApi = {
  deleted: (yol: string) => get<any[]>(`/${yol}/deleted`),
  restore: (yol: string, id: string) => patch(`/${yol}/${id}/restore`),
  hardDelete: (yol: string, id: string) => del(`/${yol}/${id}/hard`),
};
