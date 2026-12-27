import { create } from 'zustand';
import type { User } from '@/src/features/auth/types';

interface AuthState {
  sessionVersion: number;
  setSessionToken: (token: string) => void;
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  sessionVersion: 0,
  setSessionToken: (token) => {
    localStorage.setItem('tessera_token', token);
    set((state) => ({ sessionVersion: state.sessionVersion + 1 }));
  },
  user: null,
  isAuthenticated: Boolean(localStorage.getItem('tessera_token')),
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  logout: () => {
    localStorage.removeItem('tessera_token');
    set((state) => ({
      user: null,
      isAuthenticated: false,
      sessionVersion: state.sessionVersion + 1,
    }));
  },
}));

// Another tab may have changed the active account or organization.
window.addEventListener('storage', (event) => {
  if (event.key === 'tessera_token' || event.key === null) {
    useAuthStore.setState((state) => ({
      user: null,
      isAuthenticated: Boolean(localStorage.getItem('tessera_token')),
      sessionVersion: state.sessionVersion + 1,
    }));
  }
});
