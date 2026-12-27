"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { 
  Heart, MapPin, Bed, Bath, Maximize, Trash2, 
  Building2, ArrowLeft, Loader2 
} from "lucide-react";
import { useFavoris, useRemoveFavori } from "@/hooks/use-favoris";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";

export default function FavorisPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const { setLoginModalOpen } = useUIStore();
  const { data: favoris, isLoading } = useFavoris();
  const removeFavori = useRemoveFavori();

  useEffect(() => {
    if (!isAuthenticated) {
      setLoginModalOpen(true);
      // Optionnel : router.push("/") après un délai
    }
  }, [isAuthenticated, setLoginModalOpen]);

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center px-6"
        >
          <Heart size={48} className="text-muted/40 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Connectez-vous pour voir vos favoris
          </h2>
          <p className="text-secondary text-sm mb-6">
            Sauvegardez vos biens préférés et retrouvez-les ici.
          </p>
          <button
            onClick={() => setLoginModalOpen(true)}
            className="px-6 py-3 bg-primary text-white rounded-full font-medium hover:bg-primary-hover transition-all"
          >
            Se connecter
          </button>
        </motion.div>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface pt-24 flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </main>
    );
  }

  // La normalisation paginée/brute se fait désormais dans useFavoris.
  const items = favoris ?? [];

  return (
    <main className="min-h-screen bg-surface">
      {/* Header */}
      <section className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <Link 
            href="/biens" 
            className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary transition-colors mb-4"
          >
            <ArrowLeft size={16} /> Retour aux biens
          </Link>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Mes favoris
          </h1>
          <p className="text-secondary">
            {items.length} bien{items.length > 1 ? "s" : ""} sauvegardé{items.length > 1 ? "s" : ""}
          </p>
        </div>
      </section>

      {/* Liste */}
      <section className="max-w-7xl mx-auto px-6 py-8">
        {items.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <Heart size={64} className="text-muted/30 mx-auto mb-6" />
            <h3 className="text-xl font-semibold text-foreground mb-2">
              Aucun favori pour le moment
            </h3>
            <p className="text-secondary mb-8">
              Parcourez nos biens et cliquez sur le cœur pour les sauvegarder.
            </p>
            <Link href="/biens">
              <button className="px-8 py-3 bg-primary text-white rounded-full font-medium hover:bg-primary-hover transition-all">
                Découvrir les biens
              </button>
            </Link>
          </motion.div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {items.map((fav, index) => {
              const property = fav.bien;
              if (!property) return null;

              return (
                <motion.div
                  key={fav.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className="group bg-white rounded-2xl overflow-hidden border border-border hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                >
                  {/* Image avec lien */}
                  <Link href={`/biens/${property.id}`} className="block relative aspect-[4/3] bg-surface overflow-hidden">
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
                    
                    {/* Badge status */}
                    <div className="absolute top-3 right-3">
                      <span className={`${property.status === 'disponible' ? 'bg-accent' : 'bg-accent-red'} text-white text-xs font-medium px-3 py-1 rounded-full`}>
                        {property.status === 'disponible' ? 'Disponible' : 'Vendu'}
                      </span>
                    </div>

                    {/* Bouton supprimer */}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        removeFavori.mutate(fav.id);
                      }}
                      className="absolute top-3 left-3 w-8 h-8 bg-accent-red/90 backdrop-blur rounded-full flex items-center justify-center hover:bg-accent-red transition-colors"
                      title="Retirer des favoris"
                    >
                      <Trash2 size={14} className="text-white" />
                    </button>

                    <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="absolute bottom-3 left-3 text-white font-semibold capitalize">
                      {property.type_bien}
                    </div>
                  </Link>

                  {/* Content */}
                  <div className="p-5">
                    <div className="text-primary font-bold text-lg mb-1">
                      {Number(property.prix).toLocaleString()} <span className="text-sm font-normal text-muted">FCFA</span>
                    </div>
                    <Link href={`/biens/${property.id}`}>
                      <h3 className="font-semibold text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-1">
                        {property.titre}
                      </h3>
                    </Link>
                    <div className="flex items-center gap-1 text-muted text-sm mb-4">
                      <MapPin size={14} />
                      {property.localisation?.quartier ? `${property.localisation.quartier}, ` : ''}
                      {property.localisation?.ville}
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
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
