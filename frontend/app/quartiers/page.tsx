"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { MapPin, Shield, TrendingUp, Loader2, SearchX, RotateCcw } from "lucide-react";
import { useQuartiers } from "@/hooks/use-quartiers";

// Cartes visibles au 1er rendu, puis +12 à chaque clic sur "Voir plus"
const PALIER = 12;

export default function QuartiersPage() {
  const { data: quartiers, isLoading, isError, refetch } = useQuartiers();
  const [villeActive, setVilleActive] = useState<string | null>(null);
  const [limite, setLimite] = useState(PALIER);

  // Villes dérivées des données, triées par nombre de quartiers décroissant
  const villes = useMemo(() => {
    if (!quartiers) return [];
    const compteur = new Map<string, number>();
    for (const q of quartiers) {
      compteur.set(q.ville, (compteur.get(q.ville) ?? 0) + 1);
    }
    return [...compteur.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([ville, nb]) => ({ ville, nb }));
  }, [quartiers]);

  // Filtre 100% client : les données sont déjà toutes en mémoire
  const filtrees = useMemo(() => {
    if (!quartiers) return [];
    return villeActive ? quartiers.filter((q) => q.ville === villeActive) : quartiers;
  }, [quartiers, villeActive]);

  const visibles = filtrees.slice(0, limite);

  const choisirVille = (ville: string | null) => {
    setVilleActive(ville);
    setLimite(PALIER); // on repart au 1er palier à chaque changement de filtre
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-background pt-24 flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </main>
    );
  }

  // Jamais de spinner infini ni de grille vide : état explicite
  if (isError || !quartiers || quartiers.length === 0) {
    return (
      <main className="min-h-screen bg-background pt-24 px-6 flex items-center justify-center">
        <div className="text-center">
          <SearchX size={48} className="mx-auto text-secondary mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Aucun quartier disponible</h1>
          <p className="text-secondary mb-6">
            {isError
              ? "Impossible de charger le guide des quartiers."
              : "Le guide est en cours de rédaction. Revenez bientôt !"}
          </p>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
          >
            <RotateCcw size={16} />
            Réessayer
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface pb-20">
      <section className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Guide des quartiers</h1>
          <p className="text-secondary max-w-2xl">
            Découvrez les meilleurs quartiers du Sénégal. Sécurité, prix, écoles et transports :
            tout pour bien choisir avant d&apos;acheter ou louer.
          </p>
          <p className="text-sm text-muted mt-3">
            {quartiers.length} quartier{quartiers.length > 1 ? "s" : ""} référencé
            {quartiers.length > 1 ? "s" : ""}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Filtre par ville — remplace la pagination classique */}
        {villes.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <button
              onClick={() => choisirVille(null)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                villeActive === null
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-foreground border-border hover:border-primary/50"
              }`}
            >
              Tout ({quartiers.length})
            </button>
            {villes.map(({ ville, nb }) => (
              <button
                key={ville}
                onClick={() => choisirVille(ville)}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                  villeActive === ville
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-foreground border-border hover:border-primary/50"
                }`}
              >
                {ville} ({nb})
              </button>
            ))}
          </div>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibles.map((q, i) => (
            <motion.div
              key={q.slug}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 8) * 0.05 }}
            >
              <Link
                href={`/quartiers/${q.slug}`}
                className="group block bg-white rounded-2xl border border-border overflow-hidden hover:shadow-lg transition-all"
              >
                <div className="relative aspect-[16/9] bg-surface">
                  {q.image_url ? (
                    <Image
                      src={q.image_url}
                      alt={q.nom}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10" />
                  )}
                  <div className="absolute top-3 left-3">
                    <span className="px-3 py-1 bg-white/90 backdrop-blur text-xs font-medium rounded-full text-foreground">
                      {q.ville}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <h2 className="text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                    {q.nom}
                  </h2>
                  <p className="text-sm text-secondary line-clamp-2 mb-4">{q.description}</p>
                  <div className="flex items-center gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1">
                      <Shield
                        size={12}
                        className={
                          q.securite >= 4
                            ? "text-green-500"
                            : q.securite >= 3
                              ? "text-amber-500"
                              : "text-red-500"
                        }
                      />
                      Sécurité {q.securite}/5
                    </span>
                    <span className="flex items-center gap-1">
                      <TrendingUp size={12} />
                      {q.prix_moyen_m2.toLocaleString("fr-FR")} F/m²
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={12} />
                      {q.biens_count} biens
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* "Voir plus" — progressive disclosure, pas de pagination serveur */}
        {limite < filtrees.length && (
          <div className="mt-12 text-center">
            <button
              onClick={() => setLimite((l) => l + PALIER)}
              className="px-8 py-3 bg-white border border-border rounded-xl font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
            >
              Voir plus de quartiers ({filtrees.length - limite} restants)
            </button>
            <p className="text-xs text-muted mt-3">
              {visibles.length} affichés sur {filtrees.length}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}