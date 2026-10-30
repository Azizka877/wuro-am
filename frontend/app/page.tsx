"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, LogIn } from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import Hero from "@/components/Hero";
import FeaturedProperties from "@/components/FeaturedProperties";
import Features from "@/components/Features";
import HowItWorks from "@/components/HowItWorks";
import CTA from "@/components/CTA";
import Logo from "@/components/Logo";
import RecommandationsSection from "@/components/RecommandationsSection";

function SplashScreen({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2200);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      className="fixed inset-0 z-[200] bg-white flex flex-col items-center justify-center"
      exit={{ opacity: 0, y: -50 }}
      transition={{ duration: 0.6, ease: "easeInOut" }}
    >
      <Logo variant="vertical" size="xl" animated />
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: 120 }}
        transition={{ duration: 1.5, delay: 0.5, ease: "easeInOut" }}
        className="h-0.5 bg-primary mt-6 rounded-full"
      />
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="text-muted text-xs mt-4 tracking-widest uppercase"
      >
        Notre Maison au Sénégal
      </motion.p>
    </motion.div>
  );
}

function SessionExpireeToast({ onClose }: { onClose: () => void }) {
  const setLoginModalOpen = useUIStore((s) => s.setLoginModalOpen);

  useEffect(() => {
    const timer = setTimeout(onClose, 8000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const seReconnecter = () => {
    onClose();                 // ferme le toast
    setLoginModalOpen(true);   // ouvre la modale globale (layout.tsx l.48)
  };

  return (
    <div className="fixed top-24 inset-x-0 z-[90] flex justify-center pointer-events-none px-4">
      <motion.div
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -24 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="pointer-events-auto w-full max-w-md"
      >
        <div className="flex items-start gap-3 bg-white border border-accent-red/20 rounded-2xl shadow-xl shadow-accent-red/10 p-4">
          <div className="shrink-0 w-10 h-10 rounded-full bg-accent-red/10 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-accent-red" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900 text-sm">
              Votre session a expiré
            </p>
            <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">
              Par sécurité, reconnectez-vous pour continuer à publier, réserver
              ou enregistrer des favoris.
            </p>
            <button
              onClick={seReconnecter}
              className="mt-3 inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-medium rounded-full px-4 py-2 shadow-lg shadow-primary/20 transition-all"
            >
              <LogIn size={14} />
              Se reconnecter
            </button>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const [sessionExpiree, setSessionExpiree] = useState(false);

  const closeSplash = useCallback(() => setShowSplash(false), []);
  const closeToast = useCallback(() => setSessionExpiree(false), []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("session") === "expiree") {
      setShowSplash(false);
      setSessionExpiree(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  return (
    <>
      <AnimatePresence>
        {showSplash && <SplashScreen onComplete={closeSplash} />}
      </AnimatePresence>

      <AnimatePresence>
        {sessionExpiree && <SessionExpireeToast onClose={closeToast} />}
      </AnimatePresence>

      <main className="min-h-screen bg-white">
        <Hero />
        <FeaturedProperties />
        <Features />
        <RecommandationsSection />
        <HowItWorks />
        <CTA />
      </main>
    </>
  );
}