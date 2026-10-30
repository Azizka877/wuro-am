import { create } from "zustand";
import { persist } from "zustand/middleware";

export const MAX_COMPARE = 4;

interface CompareState {
  ids: number[];
  hydrated: boolean;
  toggleBien: (id: number) => boolean; // false = limite atteinte (pour un futur toast)
  removeBien: (id: number) => void;
  definirIds: (ids: number[]) => void; // deep-link ?ids= remplace la sélection
  clear: () => void;
  setHydrated: (v: boolean) => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      ids: [],
      hydrated: false,
      toggleBien: (id) => {
        const ids = get().ids;
        if (ids.includes(id)) {
          set({ ids: ids.filter((i) => i !== id) });
          return true;
        }
        if (ids.length >= MAX_COMPARE) return false;
        set({ ids: [...ids, id] });
        return true;
      },
      removeBien: (id) => set({ ids: get().ids.filter((i) => i !== id) }),
      definirIds: (ids) =>
        set({
          ids: Array.from(new Set(ids))
            .filter((i) => Number.isInteger(i) && i > 0)
            .slice(0, MAX_COMPARE),
        }),
      clear: () => set({ ids: [] }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "compare-storage",
      partialize: (state) => ({ ids: state.ids }) as CompareState,
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);