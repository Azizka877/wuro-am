// components/DeviseSelect.tsx
"use client";

import { useCurrencyStore, type Devise } from "@/stores/currency-store";

export function DeviseSelect() {
  const { devise, setDevise } = useCurrencyStore();

  return (
    <select
      value={devise}
      onChange={(e) => setDevise(e.target.value as Devise)}
      className="rounded-full border border-border bg-white/80 px-3 py-1.5 text-sm font-medium text-secondary hover:border-primary/40 focus:outline-none cursor-pointer"
      aria-label="Choisir la devise"
    >
      <option value="XOF">FCFA</option>
      <option value="EUR">€ EUR</option>
      <option value="USD">$ USD</option>
      <option value="GBP">£ GBP</option>
    </select>
  );
}