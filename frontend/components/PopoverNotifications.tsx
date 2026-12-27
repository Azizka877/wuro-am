"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuthStore } from "@/stores/auth-store";
import {
  useMarquerLue,
  useNotifications,
  useToutMarquerLu,
  type Notification,
} from "@/hooks/use-notifications";

function tempsRelatif(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "à l'instant";
  const min = Math.floor(s / 60);
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.floor(h / 24)} j`;
}

export default function PopoverNotifications({ isAuthenticated }: { isAuthenticated: boolean }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const { hydrated, bootReady } = useAuthStore();
  // Attendre que SessionBootstrap ait restauré un access token valide : sinon
  // la requête part sans Authorization et l'API répond 401 à chaque rechargement.
  const { data: notifications = [] } = useNotifications({
    enabled: isAuthenticated && hydrated && bootReady,
  });
  const marquerLue = useMarquerLue();
  const toutMarquerLu = useToutMarquerLu();

  const nonLues = notifications.filter((n) => !n.lu);

  function ouvrir(n: Notification) {
    if (!n.lu) marquerLue.mutate(n.id);
    setOuvert(false);
    if (n.url) router.push(n.url);
  }

  return (
    <Popover open={ouvert} onOpenChange={setOuvert}>
      <PopoverTrigger asChild>
        <button
          className="relative w-9 h-9 flex items-center justify-center rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
          title="Notifications"
        >
          <Bell size={18} />
          {nonLues.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-white text-[10px] font-semibold flex items-center justify-center">
              {nonLues.length > 9 ? "9+" : nonLues.length}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="font-semibold text-sm">Notifications</span>
          {nonLues.length > 0 && (
            <button
              onClick={() => toutMarquerLu.mutate()}
              className="text-xs text-primary hover:underline flex items-center gap-1"
            >
              <CheckCheck size={14} /> Tout marquer lu
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 && (
            <p className="px-4 py-8 text-sm text-center text-muted-foreground">
              Aucune notification pour l&apos;instant.
            </p>
          )}
          {notifications.map((n) => (
            <button
              key={n.id}
              onClick={() => ouvrir(n)}
              className={`w-full text-left px-4 py-3 border-b last:border-0 hover:bg-accent/50 transition-colors ${
                n.lu ? "opacity-60" : "bg-primary/5"
              }`}
            >
              <p className="text-sm font-medium">{n.titre}</p>
              {n.corps && (
                <p className="text-xs text-muted-foreground whitespace-pre-line mt-0.5 line-clamp-3">
                  {n.corps}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground mt-1">{tempsRelatif(n.cree_le)}</p>
            </button>
          ))}
        </div>
        <Link
          href="/mes-alertes"
          onClick={() => setOuvert(false)}
          className="block px-4 py-2.5 text-xs text-center text-primary hover:bg-accent/50 border-t"
        >
          Gérer mes alertes
        </Link>
      </PopoverContent>
    </Popover>
  );
}
