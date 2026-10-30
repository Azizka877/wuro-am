"use client";

import {
  Building2,
  CheckCircle2,
  Heart,
  MessageCircle,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { Prix } from "@/components/Prix";

import type { AgentStats } from "@/hooks/use-dashboard";

interface DashboardStatsProps {
  stats?: AgentStats;
  isLoading?: boolean;
}

export default function DashboardStats({
  stats,
  isLoading = false,
}: DashboardStatsProps) {
  const items = [
    {
      label: "Mes biens",
      value: stats?.total_biens ?? 0,
      icon: Building2,
    },
    {
      label: "Disponibles",
      value:
        stats?.biens_disponibles ?? 0,
      icon: CheckCircle2,
    },
    {
      label: "Biens vendus",
      value:
        stats?.biens_vendus ?? 0,
      icon: TrendingUp,
    },
    {
      label: "Messages",
      value:
        stats?.messages_count ?? 0,
      icon: MessageCircle,
    },
    {
      label: "Favoris",
      value:
        stats?.favoris_count ?? 0,
      icon: Heart,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <div
            key={item.label}
            className="rounded-2xl border border-border bg-white p-5 shadow-sm"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface">
                <Icon
                  size={20}
                  className="text-foreground"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="h-8 w-16 animate-pulse rounded bg-surface" />
            ) : (
              <p className="text-2xl font-bold text-foreground">
                {item.value}
              </p>
            )}

            <p className="mt-1 text-sm text-secondary">
              {item.label}
            </p>
          </div>
        );
      })}

      <div className="rounded-2xl border border-border bg-white p-5 shadow-sm md:col-span-3 xl:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface">
            <Wallet
              size={20}
              className="text-foreground"
            />
          </div>
        </div>

        <p className="text-2xl font-bold text-foreground">
          <Prix
            montant={
              stats?.commission_estimee ?? 0
            }
          />
        </p>

        <p className="mt-1 text-sm text-secondary">
          Commission estimée
        </p>

        <div className="mt-4 border-t border-border pt-3">
          <span className="text-xs text-muted">
            Revenus total :{" "}
          </span>

          <Prix
            montant={
              stats?.revenus_total ?? 0
            }
            className="text-sm font-semibold text-foreground"
          />
        </div>
      </div>
    </div>
  );
}