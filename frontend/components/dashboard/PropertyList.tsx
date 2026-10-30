"use client";

import Link from "next/link";

import {
  Building2,
  Plus,
} from "lucide-react";

import PropertyRow from "./PropertyRow";

import type { Bien } from "@/types/bien";

interface PropertyListProps {
  biens: Bien[];
  isLoading?: boolean;

  onDelete: (
    bien: Bien
  ) => void;
}

export default function PropertyList({
  biens,
  isLoading = false,
  onDelete,
}: PropertyListProps) {
  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Mes biens
          </h2>

          <p className="mt-1 text-sm text-secondary">
            Gérez vos annonces immobilières.
          </p>
        </div>

        <Link
          href="/agents/publier"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
        >
          <Plus size={17} />
          Ajouter un bien
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({
            length: 3,
          }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl bg-surface"
            />
          ))}
        </div>
      ) : biens.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-surface">
            <Building2
              size={26}
              className="text-muted"
            />
          </div>

          <h3 className="font-semibold text-foreground">
            Aucun bien
          </h3>

          <p className="mt-1 max-w-md text-sm text-secondary">
            Vous n'avez encore aucune
            propriété publiée.
          </p>

          <Link
            href="/agents/publier"
            className="mt-5 rounded-xl bg-foreground px-4 py-2.5 text-sm font-medium text-white"
          >
            Ajouter mon premier bien
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {biens.map((bien) => (
            <PropertyRow
              key={bien.id}
              bien={bien}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}