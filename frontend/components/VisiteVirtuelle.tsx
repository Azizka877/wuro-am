//  VisiteVirtuelle.tsx
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Play, ExternalLink } from "lucide-react";

// Seuls ces domaines peuvent être affichés dans l'iframe
const DOMAINES_AUTORISES = ["matterport.com", "youtube.com", "youtu.be"];

function urlVisiteValide(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== "https:") return false;
    return DOMAINES_AUTORISES.some(
      (d) => hostname === d || hostname.endsWith(`.${d}`)
    );
  } catch {
    return false;   // URL malformée → refusée
  }
}

interface VisiteVirtuelleProps {
  url: string | null;
  titre: string;
}

export default function VisiteVirtuelle({ url, titre }: VisiteVirtuelleProps) {
  const [ouvert, setOuvert] = useState(false);

  if (!url || !urlVisiteValide(url)) return null;   

  const isMatterport = url.includes("matterport.com");
  const label = isMatterport ? "Visite Matterport 3D" : "Visite virtuelle";

  if (!url) return null;


  return (
    <>
      {/* Bouton dans la page */}
      <div className="bg-white rounded-2xl p-6 border border-border mb-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Visite virtuelle</h2>
        <div className="relative aspect-video bg-surface rounded-xl overflow-hidden group cursor-pointer"
             onClick={() => setOuvert(true)}>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 bg-primary/90 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
              <Play size={28} className="text-white ml-1" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent">
            <p className="text-white font-medium">{label}</p>
            <p className="text-white/70 text-sm">Cliquez pour lancer la visite</p>
          </div>
        </div>
        <a 
          href={url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 mt-3 text-sm text-primary hover:underline"
        >
          <ExternalLink size={14} />
          Ouvrir dans un nouvel onglet
        </a>
      </div>

      {/* Modal plein écran */}
      <AnimatePresence>
        {ouvert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          >
            <button
              onClick={() => setOuvert(false)}
              className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
            >
              <X size={20} />
            </button>
            
            <div className="w-full max-w-6xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl">
              <iframe
                src={url}
                title={`Visite virtuelle - ${titre}`}
                className="w-full h-full border-0"
                allow="fullscreen; xr-spatial-tracking"
                allowFullScreen
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}