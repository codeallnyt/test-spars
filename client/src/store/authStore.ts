import { create } from 'zustand';
import type { AuthUser } from '../types/auth';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  isBootstrapped: boolean;
  setAuth: (user: AuthUser, token: string) => void;
  setToken: (token: string) => void;
  clearAuth: () => void;
  startBootstrap: () => void;
  finishBootstrap: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isBootstrapping: false,
  isBootstrapped: false,

  setAuth: (user, token) =>
    set((state) => ({
      ...state,
      user,
      accessToken: token,
      isAuthenticated: true,
    })),

  setToken: (token) =>
    set((state) => ({
      ...state,
      accessToken: token,
    })),

  clearAuth: () =>
    set((state) => ({
      ...state,
      user: null,
      accessToken: null,
      isAuthenticated: false,
    })),

  startBootstrap: () =>
    set((state) =>
      state.isBootstrapped
        ? state
        : {
            ...state,
            isBootstrapping: true,
          },
    ),

  finishBootstrap: () =>
    set((state) => ({
      ...state,
      isBootstrapping: false,
      isBootstrapped: true,
    })),
}));
