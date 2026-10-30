"use client";

import {
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  User,
  X,
} from "lucide-react";

import {
  useAnnulerRDV,
  useConfirmerRDV,
} from "@/hooks/use-rendezvous";

import type {
  RendezVous,
} from "@/types/rendezvous";
import { extractApiError } from "@/lib/api-errors";

interface AppointmentListProps {
  rendezVous: RendezVous[];
  isLoading?: boolean;
}

function formatDate(
  date: string
) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat(
    "fr-FR",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }
  ).format(parsed);
}

function statusLabel(
  status: RendezVous["statut"]
) {
  switch (status) {
    case "en_attente":
      return "En attente";

    case "confirme":
      return "Confirmé";

    case "annule":
      return "Annulé";

    case "termine":
      return "Terminé";
  }
}

export default function AppointmentList({
  rendezVous,
  isLoading = false,
}: AppointmentListProps) {
  const confirmerMutation =
    useConfirmerRDV();

  const annulerMutation =
    useAnnulerRDV();
const erreurRdv = confirmerMutation.error ?? annulerMutation.error;

  const isMutating =
    confirmerMutation.isPending ||
    annulerMutation.isPending;

  if (isLoading) {
    return (
      <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
        <div className="mb-6 h-6 w-48 animate-pulse rounded bg-surface" />

        <div className="space-y-3">
          {Array.from({
            length: 2,
          }).map((_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-2xl bg-surface"
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-foreground">
          Rendez-vous
        </h2>

        <p className="mt-1 text-sm text-secondary">
          Gérez les demandes de rendez-vous
          de vos clients.
        </p>
      </div>

      {rendezVous.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center">
          <CalendarDays
            size={30}
            className="mx-auto text-muted"
          />

          <p className="mt-3 font-medium text-foreground">
            Aucun rendez-vous
          </p>

          <p className="mt-1 text-sm text-secondary">
            Les nouvelles demandes
            apparaîtront ici.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rendezVous.map((rdv) => {
            const isPending =
              rdv.statut ===
              "en_attente";

            return (
              <div
                key={rdv.id}
                className="rounded-2xl border border-border p-4"
              >
                <div className="flex flex-col gap-4 md:flex-row">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {rdv.bien_titre}
                        </h3>

                        <div className="mt-2 flex flex-wrap gap-3 text-sm text-secondary">
                          <span className="inline-flex items-center gap-1.5">
                            <User
                              size={15}
                            />
                            {rdv.client_nom}
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays
                              size={15}
                            />
                            {formatDate(
                              rdv.date
                            )}
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <Clock3
                              size={15}
                            />
                            {rdv.heure}
                          </span>
                        </div>
                      </div>

                      <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-secondary">
                        {statusLabel(
                          rdv.statut
                        )}
                      </span>
                    </div>

                    {rdv.notes && (
                      <p className="mt-3 rounded-xl bg-surface p-3 text-sm text-secondary">
                        {rdv.notes}
                      </p>
                    )}
                  </div>
                    {erreurRdv && (
                    <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      {extractApiError(erreurRdv)}
                    </div>
                  )}
                                    {isPending && (
                    <div className="flex shrink-0 gap-2 md:flex-col">
                      <button
                        type="button"
                        disabled={
                          isMutating
                        }
                        onClick={() =>
                          confirmerMutation.mutate(
                            rdv.id
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 disabled:opacity-50"
                      >
                        <Check
                          size={16}
                        />
                        Confirmer
                      </button>

                      <button
                        type="button"
                        disabled={
                          isMutating
                        }
                        onClick={() =>
                          annulerMutation.mutate(
                            rdv.id
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <X size={16} />
                        Annuler
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}