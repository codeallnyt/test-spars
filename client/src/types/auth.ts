export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'FACULTY';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}
