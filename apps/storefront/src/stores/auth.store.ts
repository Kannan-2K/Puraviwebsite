import { create } from 'zustand';

export interface CustomerUser {
  id: string;
  email: string;
  name: string;
}

interface AuthState {
  accessToken: string | null;
  user: CustomerUser | null;
  setSession: (accessToken: string, user: CustomerUser) => void;
  clearSession: () => void;
}

// Access token is kept strictly in memory (never localStorage)
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  setSession: (accessToken, user) => set({ accessToken, user }),
  clearSession: () => set({ accessToken: null, user: null }),
}));
