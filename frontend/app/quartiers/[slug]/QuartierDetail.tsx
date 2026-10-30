"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  MapPin, Shield, Bus, GraduationCap, TrendingUp, ArrowLeft, Building2,
  Plane, Waves, CheckCircle2, ChevronRight, ArrowRight, HelpCircle,
} from "lucide-react";
import { useQuartiers, useQuartierBiens } from "@/hooks/use-quartiers";
import { Prix } from "@/components/Prix";

// Si tu as déjà une interface Quartier dans @/types, utilise-la à la place
interface Quartier {
  nom: string;
  slug: string;
  ville: string;
  description?: string | null;
  image_url?: string | null;
  securite: number;
  prix_moyen_m2?: number | null;
  biens_count?: number | null;
  ecoles?: string | null;
  transport?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  distance_aeroport_km?: number | string | null;
  distance_mer_km?: number | string | null;
}

interface Props {
  slug: string;
  quartier: Quartier;
  faq: { question: string; answer: string }[];
}

export default function QuartierDetail({ slug, quartier: q, faq }: Props) {
  const { data: biens } = useQuartierBiens(slug);
  const { data: tousQuartiers } = useQuartiers();

  const lat = Number(q.latitude);
  const lon = Number(q.longitude);
  const aCarte =
    q.latitude != null && q.longitude != null &&
    Number.isFinite(lat) && Number.isFinite(lon);
  const aReperes = q.distance_aeroport_km != null || q.distance_mer_km != null;

  // Atouts calculés depuis les données réelles — rien d'inventé
  const atouts: string[] = [];
  if (q.securite >= 4) atouts.push("Quartier réputé sûr");
  if (q.ecoles) atouts.push("Écoles à proximité");
  if (q.transport) atouts.push("Bien desservi");
  if (q.distance_mer_km != null && Number(q.distance_mer_km) <= 2) atouts.push("Bord de mer");
  else if (q.distance_mer_km != null && Number(q.distance_mer_km) <= 10)
    atouts.push("Plages à moins de 10 km");
  if (q.distance_aeroport_km != null && Number(q.distance_aeroport_km) <= 30)
    atouts.push("Aéroport AIBD à moins de 30 min");

  // Maillage interne : autres quartiers de la même ville
  const memesVille = (tousQuartiers ?? [])
    .filter((x: any) => x.ville === q.ville && x.slug !== q.slug)
    .slice(0, 6);

  return (
    <main className="min-h-screen bg-surface pb-20">
      {/* Hero */}
      <section className="relative h-[40vh] min-h-[300px] bg-foreground">
        {q.image_url ? (
          <Image src={q.image_url} alt={q.nom} fill className="object-cover opacity-60" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/30 to-accent/30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12">
          <div className="max-w-7xl mx-auto">
            <Link href="/quartiers" className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm mb-4 transition-colors">
              <ArrowLeft size={16} /> Retour aux quartiers
            </Link>
            <h1 className="text-3xl md:text-5xl font-bold text-white mb-2">{q.nom}</h1>
            <p className="text-white/80 flex items-center gap-2">
              <MapPin size={16} /> {q.ville}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Fil d'Ariane */}
        <nav aria-label="Fil d'Ariane" className="flex items-center gap-1 text-sm text-muted mb-8">
          <Link href="/" className="hover:text-primary transition-colors">Accueil</Link>
          <ChevronRight size={14} className="shrink-0" />
          <Link href="/quartiers" className="hover:text-primary transition-colors">Guide des quartiers</Link>
          <ChevronRight size={14} className="shrink-0" />
          <span className="text-foreground font-medium truncate">{q.nom}</span>
        </nav>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Colonne principale */}
          <div className="lg:col-span-2 space-y-6">
            {/* À propos + atouts */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-border p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">À propos de {q.nom}</h2>
              <p className="text-secondary leading-relaxed">{q.description}</p>
              {atouts.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-5 pt-5 border-t border-border">
                  {atouts.map((a) => (
                    <span key={a} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/5 text-primary text-xs font-medium rounded-full">
                      <CheckCircle2 size={14} /> {a}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Stats */}
            <div className="grid sm:grid-cols-3 gap-4">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-xl border border-border p-5">
                <Shield size={20} className={q.securite >= 4 ? "text-green-500" : q.securite >= 3 ? "text-amber-500" : "text-red-500"} />
                <p className="text-sm text-muted-foreground mt-2">Sécurité</p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-lg font-bold text-foreground">{q.securite}/5</p>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} className={`h-1.5 w-1.5 rounded-full ${n <= q.securite ? "bg-green-500" : "bg-gray-200"}`} />
                    ))}
                  </div>
                </div>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-xl border border-border p-5">
                <TrendingUp size={20} className="text-primary" />
                <p className="text-sm text-muted-foreground mt-2">Prix moyen</p>
                <p className="text-lg font-bold text-foreground">
                  {Number(q.prix_moyen_m2 ?? 0).toLocaleString("fr-FR")} <span className="text-xs font-normal">FCFA/m²</span>
                </p>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-xl border border-border p-5">
                <Building2 size={20} className="text-accent" />
                <p className="text-sm text-muted-foreground mt-2">Biens</p>
                <p className="text-lg font-bold text-foreground">{q.biens_count ?? 0}</p>
              </motion.div>
            </div>

            {/* Localisation & repères — carte OSM + distances (déjà en base !) */}
            {(aCarte || aReperes) && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="bg-white rounded-2xl border border-border p-6">
                <h2 className="text-xl font-bold text-foreground mb-4">Localisation & repères</h2>
                {aCarte && (
                  <div className="rounded-xl overflow-hidden border border-border h-[300px] mb-4">
                    <iframe
                      title={`Carte de ${q.nom}, ${q.ville}`}
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${(lon - 0.014).toFixed(4)}%2C${(lat - 0.009).toFixed(4)}%2C${(lon + 0.014).toFixed(4)}%2C${(lat + 0.009).toFixed(4)}&layer=mapnik&marker=${lat}%2C${lon}`}
                      className="w-full h-full border-0"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="flex flex-wrap gap-3 text-sm text-secondary">
                  {q.distance_aeroport_km != null && (
                    <span className="inline-flex items-center gap-1.5 bg-surface px-3 py-1.5 rounded-lg">
                      <Plane size={14} className="text-primary" /> Aéroport AIBD : {Number(q.distance_aeroport_km).toLocaleString("fr-FR")} km
                    </span>
                  )}
                  {q.distance_mer_km != null && (
                    <span className="inline-flex items-center gap-1.5 bg-surface px-3 py-1.5 rounded-lg">
                      <Waves size={14} className="text-primary" /> Mer : {Number(q.distance_mer_km).toLocaleString("fr-FR")} km
                    </span>
                  )}
                </div>
              </motion.div>
            )}

            {/* Écoles & transports */}
            {(q.ecoles || q.transport) && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white rounded-2xl border border-border p-6">
                {q.ecoles && (
                  <div className="mb-4">
                    <h3 className="flex items-center gap-2 font-semibold text-foreground mb-2">
                      <GraduationCap size={18} className="text-primary" /> Écoles & Universités
                    </h3>
                    <p className="text-sm text-secondary">{q.ecoles}</p>
                  </div>
                )}
                {q.transport && (
                  <div>
                    <h3 className="flex items-center gap-2 font-semibold text-foreground mb-2">
                      <Bus size={18} className="text-primary" /> Transports
                    </h3>
                    <p className="text-sm text-secondary">{q.transport}</p>
                  </div>
                )}
              </motion.div>
            )}

            {/* FAQ — générée depuis les vraies données (côté serveur) */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="bg-white rounded-2xl border border-border p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">Questions fréquentes sur {q.nom}</h2>
              <div className="space-y-5">
                {faq.map((f) => (
                  <div key={f.question}>
                    <h3 className="flex items-start gap-2 font-semibold text-foreground mb-1">
                      <HelpCircle size={18} className="text-primary shrink-0 mt-0.5" /> {f.question}
                    </h3>
                    <p className="text-sm text-secondary leading-relaxed">{f.answer}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Sidebar — sticky */}
          <div className="space-y-6">
            <div className="bg-primary rounded-2xl p-6 text-white lg:sticky lg:top-24">
              <h3 className="font-bold text-lg mb-2">Rechercher dans {q.nom}</h3>
              <p className="text-sm text-white/80 mb-4">Trouvez un appartement, une villa ou un terrain dans ce quartier.</p>
              <Link
                href={`/biens?ville=${encodeURIComponent(q.ville)}&quartier=${encodeURIComponent(q.nom)}`}
                className="block w-full py-3 bg-white text-primary text-center rounded-xl font-medium hover:bg-white/90 transition-colors"
              >
                Voir les biens
              </Link>
            </div>
          </div>
        </div>

        {/* Biens du quartier — cartes enrichies + lien "voir tous" */}
        {biens && biens.length > 0 && (
          <section className="mt-12">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="text-2xl font-bold text-foreground">Biens disponibles à {q.nom}</h2>
              <Link
                href={`/biens?ville=${encodeURIComponent(q.ville)}&quartier=${encodeURIComponent(q.nom)}`}
                className="shrink-0 inline-flex items-center gap-1 text-primary text-sm font-medium hover:underline"
              >
                Voir tous les biens <ArrowRight size={14} />
              </Link>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {biens.slice(0, 6).map((bien: any, i: number) => (
                <motion.div key={bien.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.05 }}>
                  <Link href={`/biens/${bien.id}`} className="group block bg-white rounded-xl border border-border overflow-hidden hover:shadow-md transition-all">
                    <div className="relative aspect-[16/10] bg-surface">
                      {bien.image_principale ? (
                        <Image src={bien.image_principale} alt={bien.titre} fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <Building2 size={32} className="absolute inset-0 m-auto text-muted/30" />
                      )}
                    </div>
                    <div className="p-4">
                      <p className="font-semibold text-foreground line-clamp-1">{bien.titre}</p>
                      <Prix montant={bien.prix} className="text-lg font-bold text-primary mt-1" />
                      {/* S'affiche seulement si ton API expose ces champs — adapte les noms */}
                      {bien.chambres != null && (
                        <p className="text-xs text-muted mt-1">{bien.chambres} chambre{Number(bien.chambres) > 1 ? "s" : ""}</p>
                      )}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Maillage interne : autres quartiers de la même ville */}
        {memesVille.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-foreground mb-6">Autres quartiers à {q.ville}</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {memesVille.map((x: any) => (
                <Link key={x.slug} href={`/quartiers/${x.slug}`} className="group flex items-center gap-3 bg-white rounded-xl border border-border p-3 hover:border-primary/40 hover:shadow-sm transition-all">
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-surface shrink-0">
                    {x.image_url ? (
                      <Image src={x.image_url} alt={x.nom} fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <Building2 size={18} className="absolute inset-0 m-auto text-muted/30" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">{x.nom}</p>
                    <p className="text-xs text-muted mt-0.5">{x.biens_count ?? 0} bien{Number(x.biens_count) > 1 ? "s" : ""}</p>
                  </div>
                  <ArrowRight size={14} className="ml-auto text-muted shrink-0" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}