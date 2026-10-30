// lib/prix.ts
import type { Devise } from "@/stores/currency-store";
import type { TauxChange } from "@/hooks/use-taux-change";

export function formatPrix(
  montantXOF: number,
  devise: Devise,
  taux?: TauxChange
): string {
  if (devise === "XOF" || !taux) {
    return `${new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 0,
    }).format(montantXOF)} FCFA`;
  }

  const converti = montantXOF * taux[devise];
  return new Intl.NumberFormat(devise === "EUR" ? "fr-FR" : "en-US", {
    style: "currency",
    currency: devise,
    maximumFractionDigits: 0,
  }).format(converti);
}