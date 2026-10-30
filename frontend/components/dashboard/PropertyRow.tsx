"use client";

import Link from "next/link";

import {
  Edit3,
  ExternalLink,
  Trash2,
} from "lucide-react";

import ImageBien from "@/components/ImageBien";
import { Prix } from "@/components/Prix";

import {
  useChangerStatus,
} from "@/hooks/use-dashboard";

import type {
  Bien,
  BienStatus,
} from "@/types/bien";

interface PropertyRowProps {
  bien: Bien;
  onDelete: (
    bien: Bien
  ) => void;
}

const statuses: {
  value: BienStatus;
  label: string;
}[] = [
  {
    value: "disponible",
    label: "Disponible",
  },
  {
    value: "en_negociation",
    label: "En négociation",
  },
  {
    value: "reserve",
    label: "Réservé",
  },
  {
    value: "vendu",
    label: "Vendu",
  },
  {
    value: "loue",
    label: "Loué",
  },
];

export default function PropertyRow({
  bien,
  onDelete,
}: PropertyRowProps) {
  const statusMutation =
    useChangerStatus();

  const handleStatusChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    statusMutation.mutate({
      id: bien.id,
      status:
        event.target.value as BienStatus,
    });
  };

  const localisation = bien.localisation;

  return (
    <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl md:h-20 md:w-28">
          <ImageBien
            src={bien.image_principale}
            alt={bien.titre}
            fill
            className="object-cover"
            containerClassName="h-full w-full"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <Link
                href={`/biens/${bien.id}`}
                className="line-clamp-1 font-semibold text-foreground hover:underline"
              >
                {bien.titre}
              </Link>

              <p className="mt-1 text-sm text-secondary">
                {localisation?.ville ??
                  "Ville non renseignée"}
                {localisation?.quartier
                  ? ` • ${localisation.quartier}`
                  : ""}
              </p>
            </div>

            <Prix
              montant={bien.prix}
              className="font-bold text-foreground"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
            <span>
              {bien.type_bien}
            </span>

            <span>
              {bien.surface} m²
            </span>

            <span>
              {bien.chambres} ch.
            </span>

            <span>
              {bien.salles_de_bain} sdb.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:flex-nowrap">
          <select
            value={bien.status}
            onChange={
              handleStatusChange
            }
            disabled={
              statusMutation.isPending
            }
            aria-label={`Statut de ${bien.titre}`}
            className="rounded-xl border border-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-foreground/10 disabled:opacity-50"
          >
            {statuses.map(
              (status) => (
                <option
                  key={status.value}
                  value={
                    status.value
                  }
                >
                  {status.label}
                </option>
              )
            )}
          </select>

          <Link
            href={`/biens/${bien.id}`}
            aria-label={`Voir ${bien.titre}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-secondary transition hover:bg-surface hover:text-foreground"
          >
            <ExternalLink
              size={17}
            />
          </Link>

          <Link
            href={`/biens/${bien.id}/modifier`}
            aria-label={`Modifier ${bien.titre}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-secondary transition hover:bg-surface hover:text-foreground"
          >
            <Edit3 size={17} />
          </Link>

          <button
            type="button"
            onClick={() =>
              onDelete(bien)
            }
            aria-label={`Supprimer ${bien.titre}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-100 text-red-600 transition hover:bg-red-50"
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}