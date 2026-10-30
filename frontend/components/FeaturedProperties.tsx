"use client";

import { motion } from "framer-motion";
import { useRef } from "react";
import { MapPin, Bed, Bath, Maximize, Heart, Loader2, Building2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useFeaturedBiens, useToggleFavori } from "@/hooks/use-biens";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import VerificationBadge from "./VerificationBadge";

export default function FeaturedProperties() {
  const ref = useRef(null);
  const { data, isLoading, isError } = useFeaturedBiens();
  const toggleFavori = useToggleFavori();
  const { isAuthenticated } = useAuthStore();
  const { setLoginModalOpen } = useUIStore();

  const properties = Array.isArray(data) ? data : data?.results ?? [];

  if (isLoading) {
    return (
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 flex justify-center">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 text-center text-accent-red">
          Erreur lors du chargement des biens en vedette.
        </div>
      </section>
    );
  }

  const handleFavori = (e: React.MouseEvent, propertyId: number, estFavori?: boolean) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      setLoginModalOpen(true);
      return;
    }
    toggleFavori.mutate(propertyId);
  };

  return (
    <section className="py-24 bg-white" ref={ref}>
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
            Biens à la <span className="text-gradient">une</span>
          </h2>
          <p className="text-secondary max-w-xl mx-auto">
            Découvrez nos propriétés sélectionnées et vérifiées.
          </p>
        </motion.div>

        {properties.length === 0 ? (
          <div className="text-center py-12 text-muted">
            Aucun bien en vedette pour le moment.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {properties.map((property: any, index: number) => (
              <motion.div
                key={property.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="group relative bg-white rounded-2xl overflow-hidden border border-border hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <Link href={`/biens/${property.id}`} className="block">
                  <div className="relative aspect-[4/3] bg-surface overflow-hidden">
                    {property.image_principale ? (
                      <Image
                        src={property.image_principale}
                        alt={property.titre}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Building2 size={48} className="text-muted/30" />
                      </div>
                    )}
                    <div className="absolute top-3 right-3 z-10">
                      <span className={`${property.status === 'disponible' ? 'bg-accent' : 'bg-accent-red'} text-white text-xs font-medium px-3 py-1 rounded-full`}>
                        {property.status === 'disponible' ? 'Disponible' : 'Vendu'}
                      </span>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="absolute bottom-3 left-3 text-white font-semibold capitalize">
                      {property.type_bien}
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="text-primary font-bold text-lg mb-1">
                      {Number(property.prix).toLocaleString()} <span className="text-sm font-normal text-muted">FCFA</span>
                    </div>
                    <h3 className="font-semibold text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-1">
                      {property.titre}
                    </h3>
                    <div className="flex items-center gap-1 text-muted text-sm mb-4">
                      <MapPin size={14} />
                      {property.localisation?.quartier ? `${property.localisation.quartier}, ` : ''}
                      {property.localisation?.ville}
                    </div>


                     <div className="flex items-center gap-2 mb-4">
                      <span className="text-xs text-muted-foreground">
                        {property.agent_nom || "Agent Wuro Am"}
                      </span>
                      <VerificationBadge statut={property.agent_verification} size="sm" />
                    </div>

                    <div className="flex items-center gap-4 text-sm text-secondary border-t border-border pt-4">
                      {property.chambres > 0 && (
                        <div className="flex items-center gap-1">
                          <Bed size={16} />
                          {property.chambres}
                        </div>
                      )}
                      {property.salles_de_bain > 0 && (
                        <div className="flex items-center gap-1">
                          <Bath size={16} />
                          {property.salles_de_bain}
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Maximize size={16} />
                        {property.surface} m²
                      </div>
                    </div>
                  </div>
                </Link>

                {/* ⬅️ BOUTON FAVORI CORRIGÉ : utilise property.id et property.est_favori */}
                <button
                  onClick={(e) => handleFavori(e, property.id, property.est_favori)}
                  className="absolute top-12 right-3 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-white/80 backdrop-blur hover:bg-white transition-all shadow-sm"
                >
                  <Heart
                    size={18}
                    className={cn(
                      "transition-colors",
                      property.est_favori
                        ? "fill-red-500 text-red-500"
                        : "text-gray-600 hover:text-red-500"
                    )}
                  />
                </button>
              </motion.div>
            ))}
          </div>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6 }}
          className="text-center mt-12"
        >
          <Link href="/biens">
            <button className="px-8 py-3 border-2 border-primary text-primary hover:bg-primary hover:text-white rounded-full font-medium transition-all">
              Voir tous les biens
            </button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}