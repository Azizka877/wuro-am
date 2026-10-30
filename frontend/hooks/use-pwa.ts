import { useEffect } from "react";

export function usePWA() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => console.log("✅ SW enregistré:", reg.scope))
        .catch((err) => console.log("❌ SW erreur:", err));
    }

    // Capte l'invite d'installation native du navigateur
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();              // empêche l'invite auto du navigateur
      (window as any).deferredPrompt = e;
    };
    const handleInstalled = () => {
      delete (window as any).deferredPrompt;
      localStorage.setItem('pwa-banner-dismissed', 'true'); // plus jamais la bannière
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);
}