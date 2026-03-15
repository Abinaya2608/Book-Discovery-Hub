import { create } from "zustand";
import { User } from "@workspace/api-client-react";

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: User) => void;
  updateUser: (user: User) => void;
  logout: () => void;
}

// Initial state reads from localStorage safely
const storedToken = typeof window !== 'undefined' ? localStorage.getItem('bookdiscovery_token') : null;
const storedUserStr = typeof window !== 'undefined' ? localStorage.getItem('bookdiscovery_user') : null;
let storedUser = null;

try {
  if (storedUserStr) storedUser = JSON.parse(storedUserStr);
} catch (e) {
  console.error("Failed to parse stored user", e);
}

export const useAuthStore = create<AuthState>((set) => ({
  token: storedToken,
  user: storedUser,
  isAuthenticated: !!storedToken,
  setAuth: (token: string, user: User) => {
    localStorage.setItem('bookdiscovery_token', token);
    localStorage.setItem('bookdiscovery_user', JSON.stringify(user));
    set({ token, user, isAuthenticated: true });
  },
  updateUser: (user: User) => {
    localStorage.setItem('bookdiscovery_user', JSON.stringify(user));
    set({ user });
  },
  logout: () => {
    localStorage.removeItem('bookdiscovery_token');
    localStorage.removeItem('bookdiscovery_user');
    set({ token: null, user: null, isAuthenticated: false });
    window.location.href = '/login';
  },
}));
