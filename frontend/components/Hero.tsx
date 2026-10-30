"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Search, MapPin, Home, Banknote } from "lucide-react";
import Link from "next/link";
import { useLocalisations } from "@/hooks/use-localisations";
import Image from "next/image";

export default function Hero() {
  const [filters, setFilters] = useState({
    type_bien: "",
    ville: "",
    prix_max: "",
  });
  
  const { data: localisations } = useLocalisations();
  const villes = [...new Set(localisations?.map((l: any) => l.ville) || [])];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (filters.type_bien) params.set("type_bien", filters.type_bien);
    if (filters.ville) params.set("ville", filters.ville);
    if (filters.prix_max) params.set("prix_max", filters.prix_max);
    
    window.location.href = `/biens?${params.toString()}`;
  };

  return (
   <section className="relative min-h-screen flex items-center overflow-hidden bg-surface">
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-20 right-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-6 py-20 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-medium mb-6"
            >
              <MapPin size={14} /> Immobilier au Sénégal
            </motion.div>

            <h1 className="text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6">
              Trouvez votre <span className="text-gradient">bien immobilier</span> au Sénégal
            </h1>

            <p className="text-lg text-secondary mb-8 max-w-lg">
              Des appartements, villas et terrains vérifiés à Dakar, Thiès et partout au Sénégal. 
              Contact direct avec les propriétaires.
            </p>

            <motion.form
              onSubmit={handleSearch}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white rounded-2xl shadow-xl p-4 border border-border"
            >
              <div className="grid sm:grid-cols-4 gap-3">
                <div className="relative">
                  <Home className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                  <select 
                    value={filters.type_bien}
                    onChange={(e) => setFilters({ ...filters, type_bien: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-surface rounded-xl text-sm text-foreground border border-border focus:outline-none focus:border-primary appearance-none"
                  >
                    <option value="">Type de bien</option>
                    <option value="appartement">Appartement</option>
                    <option value="villa">Villa</option>
                    <option value="terrain">Terrain</option>
                    <option value="bureau">Bureau</option>
                  </select>
                </div>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                  <select
                    value={filters.ville}
                    onChange={(e) => setFilters({ ...filters, ville: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-surface rounded-xl text-sm text-foreground border border-border focus:outline-none focus:border-primary appearance-none"
                  >
                    <option value="">Localisation</option>
                    {villes.map((ville: string) => (
                      <option key={ville} value={ville}>{ville}</option>
                    ))}
                  </select>
                </div>
                <div className="relative">
                  <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                  <input
                    type="number"
                    placeholder="Budget max (FCFA)"
                    value={filters.prix_max}
                    onChange={(e) => setFilters({ ...filters, prix_max: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-surface rounded-xl text-sm text-foreground border border-border focus:outline-none focus:border-primary placeholder:text-muted"
                  />
                </div>
                <button 
                  type="submit"
                  className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white rounded-xl py-3 font-medium transition-all"
                >
                  <Search size={18} /> Rechercher
                </button>
              </div>
            </motion.form>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex gap-8 mt-10"
            >
              <Link href="/biens" className="group">
                <div className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">500+</div>
                <div className="text-sm text-muted">Biens disponibles</div>
              </Link>
              <Link href="/biens" className="group">
                <div className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">200+</div>
                <div className="text-sm text-muted">Propriétaires</div>
              </Link>
              <div>
                <div className="text-2xl font-bold text-foreground">14</div>
                <div className="text-sm text-muted">Régions couvertes</div>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="relative hidden lg:block"
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1613490493576-7fde63acd811" // ou URL externe si vous n'avez pas encore de photos locales
                alt="Villa moderne au Sénégal avec piscine"
                width={600}
                height={750}
                className="object-cover w-full h-full"
                priority // ← Important pour le LCP (Core Web Vitals)
              />
  {/* Overlay subtil pour le texte si besoin */}
           <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
          </div>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl p-4 border border-border"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center">
                  <Home className="text-accent" size={20} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">Villa vérifiée</div>
                  <div className="text-xs text-muted">Médina, Dakar</div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}