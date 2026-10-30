"use client";

import Link from "next/link";
import { Scale } from "lucide-react";
import { useCompareStore } from "@/stores/compare-store";


export function ComparateurBadge() {
  const ids = useCompareStore((s) => s.ids);
  const hydrated = useCompareStore((s) => s.hydrated);

  if (!hydrated || ids.length === 0) return null;

  return (
    <Link
      href="/comparer"
      className="relative w-9 h-9 flex items-center justify-center rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
      title="Comparer mes biens"
    >
      <Scale size={18} />
      <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white">
        {ids.length}
      </span>
    </Link>
  );
}