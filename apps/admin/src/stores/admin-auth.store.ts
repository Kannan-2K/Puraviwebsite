import { create } from 'zustand';
import type { AdminRole } from '@puravi/shared';

export interface AdminProfile {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

interface AdminAuthState {
  accessToken: string | null;
  admin: AdminProfile | null;
  setSession: (accessToken: string, admin: AdminProfile) => void;
  clearSession: () => void;
}

export const useAdminAuthStore = create<AdminAuthState>((set) => ({
  accessToken: null,
  admin: null,
  setSession: (accessToken, admin) => set({ accessToken, admin }),
  clearSession: () => set({ accessToken: null, admin: null }),
}));
