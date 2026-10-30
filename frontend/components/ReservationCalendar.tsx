"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar as CalendarIcon, Moon, Loader2, CheckCircle } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { useDisponibilites, useReserver } from "@/hooks/use-reservations";

function DateInput({ label, value, onChange, min }: { 
  label: string; 
  value: string; 
  onChange: (v: string) => void; 
  min?: string 
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
      <input
        type="date"
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2.5 bg-surface rounded-xl border border-border text-sm focus:outline-none focus:border-primary"
      />
    </div>
  );
}

interface ReservationCalendarProps {
  bienId: number;
  bienTitre: string;
}

export default function ReservationCalendar({ bienId, bienTitre }: ReservationCalendarProps) {
  const { isAuthenticated } = useAuthStore();
  const { setLoginModalOpen } = useUIStore();
  const { data: dispos, isLoading } = useDisponibilites(bienId);
  const reserver = useReserver();

  const [debut, setDebut] = useState("");
  const [fin, setFin] = useState("");
  const [success, setSuccess] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  // Calcul prix estimé — dispos est garanti comme tableau grâce au hook
  const prixEstime = (() => {
    if (!debut || !fin || !dispos || dispos.length === 0) return 0;
    const d1 = new Date(debut);
    const d2 = new Date(fin);
    if (d2 <= d1) return 0;

    let total = 0;
    const cur = new Date(d1);
    while (cur < d2) {
      const dateStr = cur.toISOString().split("T")[0];
      const jour = dispos.find((d) => d.date === dateStr);
      if (jour && !jour.est_reserve) {
        total += jour.prix_nuit;
      } else {
        return -1; // Indisponible
      }
      cur.setDate(cur.getDate() + 1);
    }
    return total;
  })();

  const nbNuits = (() => {
    if (!debut || !fin) return 0;
    const d1 = new Date(debut);
    const d2 = new Date(fin);
    const diff = Math.max(0, Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)));
    return diff;
  })();

  const handleReserver = () => {
    if (!isAuthenticated) {
      setLoginModalOpen(true);
      return;
    }
    if (!debut || !fin || prixEstime <= 0) return;

    reserver.mutate(
      { bien: bienId, date_debut: debut, date_fin: fin },
      {
        onSuccess: () => {
          setSuccess(true);
          setDebut("");
          setFin("");
          setTimeout(() => setSuccess(false), 4000);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-border p-6">
        <div className="flex items-center justify-center py-8">
          <Loader2 size={20} className="animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-border p-6">
      <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
        <CalendarIcon size={18} className="text-primary" />
        Réserver ce bien
      </h3>

      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-green-50 border border-green-200 rounded-xl p-3 mb-4 flex items-center gap-2 text-sm text-green-700"
          >
            <CheckCircle size={16} />
            Réservation envoyée ! Vérifiez votre email.
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3 mb-4">
        <DateInput label="Arrivée" value={debut} onChange={setDebut} min={today} />
        <DateInput label="Départ" value={fin} onChange={setFin} min={debut || today} />
      </div>

      {nbNuits > 0 && (
        <div className="bg-surface rounded-xl p-4 mb-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-secondary">
              <Moon size={14} className="inline mr-1" />
              {nbNuits} nuit{nbNuits > 1 ? "s" : ""}
            </span>
            <span className="font-medium text-foreground">
              {prixEstime > 0 ? prixEstime.toLocaleString() : "---"} FCFA
            </span>
          </div>
          {prixEstime === -1 && (
            <p className="text-xs text-red-500">Certaines dates ne sont pas disponibles.</p>
          )}
        </div>
      )}

      <button
        onClick={handleReserver}
        disabled={!debut || !fin || prixEstime <= 0 || reserver.isPending}
        className="w-full py-3 bg-primary hover:bg-primary-hover text-white rounded-xl font-medium transition-all disabled:opacity-40 flex items-center justify-center gap-2"
      >
        {reserver.isPending ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Envoi...
          </>
        ) : (
          isAuthenticated ? "Réserver maintenant" : "Connectez-vous pour réserver"
        )}
      </button>

      <p className="text-xs text-center text-muted-foreground mt-3">
        Aucun prélèvement immédiat. L&apos;agent confirmera sous 2h.
      </p>
    </div>
  );
}