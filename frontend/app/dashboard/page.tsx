"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  CalendarDays,
  RefreshCw,
} from "lucide-react";

import { useRouter } from "next/navigation";

import DashboardStats from "@/components/dashboard/DashboardStats";
import AgentVerification from "@/components/dashboard/AgentVerification";
import AppointmentList from "@/components/dashboard/AppointmentList";
import DeletePropertyModal from "@/components/dashboard/DeletePropertyModal";
import PropertyList from "@/components/dashboard/PropertyList";

import {
  useAgentStats,
  useMesBiens,
} from "@/hooks/use-dashboard";

import {
  useRendezVous,
} from "@/hooks/use-rendezvous";

import { useAuthStore } from "@/stores/auth-store";

import type { Bien } from "@/types/bien";

export default function DashboardPage() {
  const router = useRouter();

    const {
    user,
    hydrated,
    isAuthenticated,
    isAgent,
    bootReady,
  } = useAuthStore();

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats,
  } = useAgentStats();

  const {
    data: biens = [],
    isLoading: biensLoading,
    isError: biensError,
    refetch: refetchBiens,
  } = useMesBiens();

  // Dans DashboardPage :
const { data: rendezVous = [], isLoading: rdvLoading, refetch: refetchRdv } =
  useRendezVous({ enabled: hydrated && isAuthenticated && isAgent });

  const [
    deleteBien,
    setDeleteBien,
  ] = useState<Bien | null>(null);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/");
      return;
    }

    if (!isAgent) {
      router.replace("/biens");
    }
  }, [
    hydrated,
    isAuthenticated,
    isAgent,
    router,
  ]);

  if (!hydrated || !bootReady) {
    return (
      <main className="min-h-screen bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-white" />
        </div>
      </main>
    );
  }

  if (
    !isAuthenticated ||
    !isAgent
  ) {
    return null;
  }

  const firstName =
    user?.first_name ||
    user?.username ||
    "Agent";

  const handleRefresh = async () => {
    await Promise.all([
      refetchStats(),
      refetchBiens(),
      refetchRdv()
    ]);
  };

  return (
    <main className="min-h-screen bg-surface pt-16">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-secondary">
              Tableau de bord
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Bonjour {firstName} 👋
            </h1>

            <p className="mt-2 text-sm text-secondary">
              Retrouvez ici la gestion de vos
              biens et vos rendez-vous.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={
              statsLoading ||
              biensLoading
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                statsLoading ||
                biensLoading
                  ? "animate-spin"
                  : ""
              }
            />

            Actualiser
          </button>
        </header>

        {/* Stats */}
        <DashboardStats
          stats={stats}
          isLoading={statsLoading}
        />

        {statsError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Impossible de récupérer les
            statistiques.
          </div>
        )}

        {/* Verification */}
        <div className="mt-6">
          <AgentVerification
            verification={
              user?.verification
            }
          />
        </div>

        {/* Main content */}
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(360px,1fr)]">
          <PropertyList
            biens={biens}
            isLoading={biensLoading}
            onDelete={(bien) =>
              setDeleteBien(bien)
            }
          />

          <AppointmentList
            rendezVous={rendezVous}
            isLoading={rdvLoading}
          />
        </div>

        {biensError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Impossible de récupérer vos
            biens.
          </div>
        )}

        {/* Footer information */}
        <div className="mt-6 flex items-center gap-2 rounded-2xl border border-border bg-white p-4 text-sm text-secondary shadow-sm">
          <CalendarDays
            size={17}
          />

          <span>
            Vos rendez-vous et demandes
            clients sont automatiquement
            actualisés.
          </span>
        </div>
      </div>

      {/* Delete modal */}
      <DeletePropertyModal
        isOpen={
          deleteBien !== null
        }
        bienId={
          deleteBien?.id ?? null
        }
        bienTitle={
          deleteBien?.titre
        }
        onClose={() =>
          setDeleteBien(null)
        }
      />
    </main>
  );
}