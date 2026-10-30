"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export default function EmptyState({
  icon: Icon,
  titre,
  description,
  ctaLabel,
  ctaHref,
}: {
  icon: LucideIcon;
  titre: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border-2 border-dashed border-border bg-surface/50">
      <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-primary" />
      </div>
      <h3 className="font-semibold text-foreground">{titre}</h3>
      <p className="text-sm text-secondary mt-1 max-w-sm leading-relaxed">
        {description}
      </p>
      {ctaLabel && ctaHref && (
        <Link
          href={ctaHref}
          className="mt-5 inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white text-sm font-medium rounded-full px-5 py-2.5 shadow-lg shadow-primary/20 transition-all"
        >
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}