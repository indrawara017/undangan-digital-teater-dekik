export interface CastMember {
  id: string;
  name: string;
  generation?: number | null;
  position?: string;
  photoUrl: string;
}

export type AnggotaMember = CastMember;
