"use client";

import { useState } from "react";
import { Star, Send, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { useAvis, useCreerAvis, useMoyenneAvis } from "@/hooks/use-avis";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function Etoiles({ note, interactive = false, onChange }: { 
  note: number; 
  interactive?: boolean; 
  onChange?: (n: number) => void 
}) {
  const [hover, setHover] = useState(0);
  
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={!interactive}
          onClick={() => interactive && onChange?.(i)}
          onMouseEnter={() => interactive && setHover(i)}
          onMouseLeave={() => interactive && setHover(0)}
          className={`transition-transform ${interactive ? "hover:scale-110 cursor-pointer" : "cursor-default"}`}
        >
          <Star
            size={interactive ? 28 : 16}
            className={
              i <= (hover || note)
                ? "fill-yellow-400 text-yellow-400"
                : "fill-none text-gray-300"
            }
          />
        </button>
      ))}
    </div>
  );
}

export default function AvisSection({ bienId }: { bienId: number }) {
  const { isAuthenticated } = useAuthStore();
  const { setLoginModalOpen } = useUIStore();
  const { data: avis, isLoading } = useAvis(bienId);
  const { data: stats } = useMoyenneAvis(bienId);
  const creerAvis = useCreerAvis();
  
  const [note, setNote] = useState(0);
  const [commentaire, setCommentaire] = useState("");
  const [erreur, setErreur] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErreur("");
    
    if (!isAuthenticated) {
      setLoginModalOpen(true);
      return;
    }
    if (note === 0) {
      setErreur("Veuillez sélectionner une note.");
      return;
    }
    if (commentaire.trim().length < 5) {
      setErreur("Le commentaire doit faire au moins 5 caractères.");
      return;
    }

    creerAvis.mutate(
      { bien: bienId, note, commentaire: commentaire.trim() },
      {
        onSuccess: () => {
          setNote(0);
          setCommentaire("");
        },
        onError: (err: any) => {
          setErreur(err.response?.data?.detail || err.response?.data?.non_field_errors?.[0] || "Erreur lors de l'envoi.");
        },
      }
    );
  };

  return (
    <section className="mt-12 border-t border-border pt-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-foreground">
          Avis & Notations
        </h2>
        {stats && stats.total > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.moyenne}</span>
            <Etoiles note={Math.round(stats.moyenne)} />
            <span className="text-sm text-muted-foreground">({stats.total} avis)</span>
          </div>
        )}
      </div>

      {/* Formulaire */}
      <form onSubmit={handleSubmit} className="bg-surface rounded-xl p-6 mb-8">
        <h3 className="text-sm font-semibold text-foreground mb-3">
          Laisser un avis
        </h3>
        <div className="mb-4">
          <label className="text-sm text-muted-foreground mb-2 block">Votre note</label>
          <Etoiles note={note} interactive onChange={setNote} />
        </div>
        <Textarea
          placeholder="Partagez votre expérience avec ce bien..."
          value={commentaire}
          onChange={(e) => setCommentaire(e.target.value)}
          className="mb-4 min-h-[100px]"
        />
        {erreur && (
          <p className="text-sm text-red-500 mb-3">{erreur}</p>
        )}
        <Button 
          type="submit" 
          disabled={creerAvis.isPending}
          className="gap-2"
        >
          <Send size={16} />
          {creerAvis.isPending ? "Envoi..." : "Publier mon avis"}
        </Button>
      </form>

      {/* Liste des avis */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse bg-surface h-24 rounded-xl" />
          ))}
        </div>
      ) : avis && avis.length > 0 ? (
        <div className="space-y-4">
          <AnimatePresence>
            {avis.map((a) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-border rounded-xl p-5"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                      {a.auteur_initiales}
                    </div>
                    <div>
                      <p className="font-medium text-foreground text-sm">{a.auteur_nom}</p>
                      <p className="text-xs text-muted-foreground">{a.date_formattee}</p>
                    </div>
                  </div>
                  <Etoiles note={a.note} />
                </div>
                <p className="text-sm text-secondary leading-relaxed mt-2">
                  {a.commentaire}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground text-sm bg-surface rounded-xl">
          Aucun avis pour le moment. Soyez le premier à donner votre avis !
        </div>
      )}
    </section>
  );
}