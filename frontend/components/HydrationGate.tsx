"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";

export default function HydrationGate({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const hasHydrated = useAuthStore((state) => state._hasHydrated);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Pendant la première render côté serveur OU tant que Zustand n'a pas réhydraté
  if (!mounted || !hasHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return <>{children}</>;
}