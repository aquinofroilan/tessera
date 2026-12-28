import { create } from 'zustand';
import type { User } from '@/src/features/auth/types';
import { queryClient } from '@/src/lib/react-query';

const SESSION_TOKEN_KEY = 'tessera_token';

export function getSessionToken() {
  return localStorage.getItem(SESSION_TOKEN_KEY);
}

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
    localStorage.setItem(SESSION_TOKEN_KEY, token);
    queryClient.clear();
    set((state) => ({
      user: null,
      isAuthenticated: true,
      sessionVersion: state.sessionVersion + 1,
    }));
  },
  user: null,
  isAuthenticated: Boolean(getSessionToken()),
  setUser: (user) => set({ user }),
  logout: () => {
    localStorage.removeItem(SESSION_TOKEN_KEY);
    queryClient.clear();
    set((state) => ({
      user: null,
      isAuthenticated: false,
      sessionVersion: state.sessionVersion + 1,
    }));
  },
}));

// Another tab may have changed the active account or organization.
window.addEventListener('storage', (event) => {
  if (
    event.storageArea === localStorage &&
    (event.key === SESSION_TOKEN_KEY || event.key === null)
  ) {
    queryClient.clear();
    useAuthStore.setState((state) => ({
      user: null,
      isAuthenticated: Boolean(getSessionToken()),
      sessionVersion: state.sessionVersion + 1,
    }));
  }
});
