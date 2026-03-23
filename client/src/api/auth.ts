import api from './client';
import type { AuthUser } from '../types/auth';

export interface LoginDto {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export const authApi = {
  login: (body: LoginDto) =>
    api.post<LoginResponse>('/auth/login', body),

  /** Refresh access token using HTTP-only cookie (called automatically by interceptor) */
  refresh: () =>
    api.post<{ accessToken: string }>('/auth/refresh'),

  /** Restore session on page reload — cookie is sent automatically */
  me: () =>
    api.get<AuthUser>('/auth/me'),

  logout: () =>
    api.post('/auth/logout'),

  changePassword: (body: any) =>
    api.patch('/auth/change-password', body),
};
