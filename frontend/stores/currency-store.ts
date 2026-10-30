// stores/currency-store.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Devise = "XOF" | "EUR" | "USD" | "GBP";

interface CurrencyState {
  devise: Devise;
  setDevise: (devise: Devise) => void;
}

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set) => ({
      devise: "XOF",
      setDevise: (devise) => set({ devise }),
    }),
    { name: "wuroam-devise" }
  )
);