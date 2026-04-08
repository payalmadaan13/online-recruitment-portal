export type Role = 'CANDIDATE' | 'EMPLOYER' | 'ADMIN';

export interface AuthPayload {
  userId: string;
  role: Role;
}
