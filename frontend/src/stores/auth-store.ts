import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { User } from "@/features/auth/auth.types";

const STORAGE_NAME = "admit.auth";
const LEGACY_TOKEN_KEY = "admit.token";
let persistenceWarningShown = false;

function warnPersistenceUnavailable() {
  if (persistenceWarningShown) return;
  persistenceWarningShown = true;
  console.warn("Auth state couldn't be persisted to local storage.");
}

const authStorage: StateStorage = {
  getItem(name) {
    try {
      const currentValue = localStorage.getItem(name);
      if (currentValue) return currentValue;

      const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
      return legacyToken
        ? JSON.stringify({ state: { accessToken: legacyToken, user: null }, version: 0 })
        : null;
    } catch {
      warnPersistenceUnavailable();
      return null;
    }
  },
  setItem(name, value) {
    try {
      localStorage.setItem(name, value);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
    } catch {
      warnPersistenceUnavailable();
    }
  },
  removeItem(name) {
    try {
      localStorage.removeItem(name);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
    } catch {
      warnPersistenceUnavailable();
    }
  },
};

interface AuthState {
  accessToken: string | null;
  user: User | null;
  setAccessToken: (accessToken: string) => void;
  setSession: (accessToken: string, user: User) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      setAccessToken: (accessToken) => set({ accessToken, user: null }),
      setSession: (accessToken, user) => set({ accessToken, user }),
      setUser: (user) => set({ user }),
      clearAuth: () => set({ accessToken: null, user: null }),
    }),
    {
      name: STORAGE_NAME,
      storage: createJSONStorage(() => authStorage),
    },
  ),
);
