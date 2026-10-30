import { useEffect } from "react";

export function usePWA() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => console.log("✅ SW enregistré:", reg.scope))
        .catch((err) => console.log("❌ SW erreur:", err));
    }
  }, []);
}