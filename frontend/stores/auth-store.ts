import { create } from "zustand";

import {
  persist,
  createJSONStorage,
  type PersistOptions,
} from "zustand/middleware";

import type { User } from "@/types/user";

interface AuthState {
  user: User | null;
  accessToken: string | null;   
  isAuthenticated: boolean;
  isAgent: boolean;
  hydrated: boolean;
  _hasHydrated: boolean;
  setHasHydrated: (v: boolean) => void;
  setUser: (user: User | null) => void;
  setAccessToken: (token: string | null) => void;
  logout: () => void;
  setHydrated: (value: boolean) => void;
  bootReady: boolean;                    
  setBootReady: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isAgent: false,
      hydrated: false,
      _hasHydrated: false,
      setHasHydrated: (v) => set({ _hasHydrated: v }),
      setUser: (user) =>
        set({ user, isAuthenticated: !!user, isAgent: user?.est_agent ?? false }),
      setAccessToken: (accessToken) => set({ accessToken }),
      logout: () =>
        set({ user: null, accessToken: null, isAuthenticated: false, isAgent: false }),
      setHydrated: (hydrated) => set({ hydrated }),
      bootReady: false,
      setBootReady: (bootReady) => set({ bootReady }),
    }),
    {
      name: "wuroam-auth",
      storage: createJSONStorage(() => localStorage),
      // skipHydration: true,
      partialize: (state) => ({ user: state.user }) as AuthState,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AuthState>;
        return {
          ...current,
          ...p,
          isAuthenticated: !!p.user,
          isAgent: p.user?.est_agent ?? false,
        };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error) console.error("Réhydratation auth échouée :", error);
        state?.setHydrated(true);
      },
    }
  )
);