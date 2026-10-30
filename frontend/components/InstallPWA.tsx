// components/InstallPWA.tsx
"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Download } from "lucide-react";

export default function InstallPWA() {
  const [showBanner, setShowBanner] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    
    // Vérifier si l'app est déjà installée
    const isInstalled = window.matchMedia('(display-mode: standalone)').matches;
    const dismissed = localStorage.getItem('pwa-banner-dismissed');
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (!isInstalled && !dismissed && !isIOS) {
      // Afficher la bannière après quelques secondes
      const timer = setTimeout(() => setShowBanner(true), 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('pwa-banner-dismissed', 'true');
  };

  // ✅ Éviter l'hydratation mismatch
  if (!isMounted) return null;

  return (
    <AnimatePresence>
      {showBanner && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-0 left-0 right-0 bg-primary text-white px-6 py-4 z-50 flex items-center justify-between shadow-lg"
        >
          <div className="flex items-center gap-3">
            <Download size={20} className="text-white" />
            <div>
              <div className="font-semibold text-sm">
                Installez Wuro Am sur votre téléphone
              </div>
              <div className="text-xs text-white/70">
                Obtenez l'app pour une expérience optimale
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDismiss}
              className="px-4 py-1.5 bg-white/20 rounded-lg text-sm hover:bg-white/30 transition-colors"
            >
              Plus tard
            </button>
            <button
              onClick={() => {
                const promptEvent = (window as any).deferredPrompt;
                if (promptEvent) {
                  promptEvent.prompt();                       
                  promptEvent.userChoice.then(() => {
                    (window as any).deferredPrompt = null;
                    setShowBanner(false);
                  });
                } else {
                  // Pas d'invite dispo (iOS, déjà refusée récemment…) → on referme proprement
                  setShowBanner(false);
                  localStorage.setItem('pwa-banner-dismissed', 'true');
                }
              }}
              className="px-4 py-1.5 bg-white text-primary rounded-lg text-sm font-semibold hover:bg-gray-100 transition-colors"
            >
              Installer
            </button>
            <button
              onClick={handleDismiss}
              className="p-1 hover:bg-white/20 rounded-full transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}