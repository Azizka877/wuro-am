// components/Prix.tsx
"use client";

import { useEffect, useState } from "react";
import { useCurrencyStore } from "@/stores/currency-store";
import { useTauxChange } from "@/hooks/use-taux-change";
import { formatPrix } from "@/lib/prix";

interface PrixProps {
  montant: number | string;   
  className?: string;
}

export function Prix({ montant, className }: PrixProps) {
  const { devise } = useCurrencyStore();
  const { data: taux } = useTauxChange();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // ⬅️ Conversion string → number ("60000000.00" → 60000000)
  const valeur = typeof montant === "string" ? parseFloat(montant) : montant;

  if (!mounted || isNaN(valeur)) {
    return <span className={className}>{formatPrix(valeur || 0, "XOF")}</span>;
  }

  return (
    <span className={className} title={formatPrix(valeur, "XOF")}>
      {formatPrix(valeur, devise, taux)}
    </span>
  );
}