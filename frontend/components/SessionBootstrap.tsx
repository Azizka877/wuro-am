"use client";

import { useEffect } from "react";
import { refreshAccessToken } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

// Restaure le token au boot : l'user est réhydraté du localStorage mais
// l'access token vit en mémoire vive uniquement.
// Sans user réhydraté, on ne fait RIEN (sinon on éjecterait les visiteurs
// anonymes vers /?session=expiree à chaque chargement).
export default function SessionBootstrap() {
   useEffect(() => {
    const { hydrated, isAuthenticated, setBootReady } = useAuthStore.getState();
    if (!hydrated || !isAuthenticated) {
      setBootReady(true);   // visiteur anonyme : rien à restaurer
      return;
    }
    refreshAccessToken()
      .catch(() => {
        useAuthStore.getState().logout();
        if (!window.location.search.includes("session=expiree")) {
          window.location.href = "/?session=expiree";
        }
      })
      .finally(() => useAuthStore.getState().setBootReady(true));
  }, []);

  return null;
}