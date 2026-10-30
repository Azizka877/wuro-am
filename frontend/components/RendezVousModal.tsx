"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Calendar, Clock, Send, Loader2, CheckCircle } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { useCreerRendezVous } from "@/hooks/use-rendezvous";

interface RendezVousModalProps {
  isOpen: boolean;
  onClose: () => void;
  bienId: number;
  bienTitre: string;
}

export default function RendezVousModal({ isOpen, onClose, bienId, bienTitre }: RendezVousModalProps) {
  const { isAuthenticated } = useAuthStore();
  const { setLoginModalOpen } = useUIStore();
  const creerRDV = useCreerRendezVous();

  const [date, setDate] = useState("");
  const [heure, setHeure] = useState("10:00");
  const [notes, setNotes] = useState("");
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setLoginModalOpen(true);
      onClose();
      return;
    }

    creerRDV.mutate(
      { bien: bienId, date, heure, notes },
      {
        onSuccess: () => {
          setSuccess(true);
          setDate("");
          setHeure("10:00");
          setNotes("");
          setTimeout(() => {
            setSuccess(false);
            onClose();
          }, 3000);
        },
      }
    );
  };

  // Génère les créneaux disponibles (9h-18h, par tranche de 30min)
  const creneaux = [];
  for (let h = 9; h <= 17; h++) {
    creneaux.push(`${h.toString().padStart(2, "0")}:00`);
    creneaux.push(`${h.toString().padStart(2, "0")}:30`);
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-muted hover:text-foreground transition-colors"
          >
            <X size={20} />
          </button>

          {success ? (
            <div className="py-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} className="text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Demande envoyée !</h3>
              <p className="text-sm text-secondary">
                L'agent vous confirmera le rendez-vous sous peu.
              </p>
            </div>
          ) : (
            <>
              <h3 className="text-xl font-bold text-foreground mb-1">Prendre rendez-vous</h3>
              <p className="text-sm text-muted-foreground mb-6">{bienTitre}</p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Date
                  </label>
                  <div className="relative">
                    <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split("T")[0]}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Créneau horaire
                  </label>
                  <div className="relative">
                    <Clock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <select
                      value={heure}
                      onChange={(e) => setHeure(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm appearance-none"
                    >
                      {creneaux.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Notes (optionnel)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Précisez vos disponibilités ou questions..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creerRDV.isPending || !date}
                  className="w-full py-3 bg-primary hover:bg-primary-hover text-white rounded-xl font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {creerRDV.isPending ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Envoi...
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      Demander un rendez-vous
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}