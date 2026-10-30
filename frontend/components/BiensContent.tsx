"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search, MapPin, Bed, Bath, Maximize, Heart, Loader2,
  Building2, LayoutGrid, Map as MapIcon,
  Scale
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { Prix } from "@/components/Prix";
import { useCompareStore } from "@/stores/compare-store";
import BadgeStatut from "@/components/BadgeStatut";
import { useBiens, useToggleFavori } from "@/hooks/use-biens";
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] rounded-2xl bg-gray-100 flex items-center justify-center">
      <Loader2 className="animate-spin text-indigo-600" size={32} />
    </div>
  ),
});

export default function BiensContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const { ids: compareIds, toggleBien } = useCompareStore();


  const [filters, setFilters] = useState({
    type_transaction: "",
    type_bien: "",
    ville: "",
    prix_min: "",
    prix_max: "",
    surface_min: "",
    surface_max: "",
    chambres: "",
    search: "",
    ordering: "-date_creation",
  });

  // Lecture initiale depuis l'URL (une seule fois au mount)
  useEffect(() => {
    setFilters({
      type_transaction: searchParams.get("type_transaction") || "",
      type_bien: searchParams.get("type_bien") || "",
      ville: searchParams.get("ville") || "",
      prix_min: searchParams.get("prix_min") || "",
      prix_max: searchParams.get("prix_max") || "",
      surface_min: searchParams.get("surface_min") || "",
      surface_max: searchParams.get("surface_max") || "",
      chambres: searchParams.get("chambres") || "",
      search: searchParams.get("search") || "",
      ordering: searchParams.get("ordering") || "-date_creation",
    });
  }, []);

    // Sync si l'URL change pendant qu'on est déjà sur la page (clic navbar)
  const urlTypeTransaction = searchParams.get("type_transaction") || "";
  useEffect(() => {
    setFilters(prev =>
      prev.type_transaction === urlTypeTransaction
        ? prev
        : { ...prev, type_transaction: urlTypeTransaction }
    );
  }, [urlTypeTransaction]);

  const { data, isLoading, isError } = useBiens({
    type_transaction: filters.type_transaction || undefined,
    type_bien: filters.type_bien || undefined,
    ville: filters.ville || undefined,
    prix_min: filters.prix_min ? Number(filters.prix_min) || undefined : undefined,
    prix_max: filters.prix_max ? Number(filters.prix_max) || undefined : undefined,
    surface_min: filters.surface_min ? Number(filters.surface_min) || undefined : undefined,
    surface_max: filters.surface_max ? Number(filters.surface_max) || undefined : undefined,
    chambres: filters.chambres ? Number(filters.chambres) : undefined,
    search: filters.search || undefined,
    ordering: filters.ordering,
  });

  const { isAuthenticated } = useAuthStore();
  const toggleFavori = useToggleFavori();
  const { setLoginModalOpen } = useUIStore();

  const properties = data?.results ?? [];

  const updateFilter = useCallback((key: string, value: string) => {
    if ((key.includes("prix") || key.includes("surface")) && Number(value) < 0) {
    return;
  }
    setFilters(prev => {
      const newFilters = { ...prev, [key]: value };
      
      // Sync URL avec router.replace (pas window.history)
      const params = new URLSearchParams();
      Object.entries(newFilters).forEach(([k, v]) => {
        if (v && v !== "-date_creation") params.set(k, v);
      });
      
      // Utilise requestAnimationFrame pour éviter le dispatch trop tôt
      requestAnimationFrame(() => {
        router.replace(`${pathname}?${params.toString()}`);
      });
      
      return newFilters;
    });
  }, [router, pathname]);

  const resetFilters = useCallback(() => {
    setFilters({
      type_transaction: "",
      type_bien: "", ville: "", prix_min: "", prix_max: "",
      surface_min: "", surface_max: "", chambres: "",
      search: "", ordering: "-date_creation",
    });
    router.replace(pathname);
  }, [router, pathname]);

  const hasFilters = Object.entries(filters).some(([k, v]) => v !== "" && v !== "-date_creation");

  if (isLoading) {
    return (
      <main className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </main>
    );
  }

  if (isError) {
    return (
      <main className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
        <div className="text-center text-red-600">
          Erreur lors du chargement. Vérifiez que le backend est lancé.
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Nos biens immobiliers</h1>
          <p className="text-gray-500">Trouvez votre bien immobilier</p>
        </div>
      </section>

      {/* Filtres HTML natif */}
      <section className="bg-white border-b border-gray-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center bg-gray-100 rounded-xl p-1 border border-gray-200 shrink-0">
              {[
                { value: "", label: "Tout" },
                { value: "vente", label: "Vente" },
                { value: "location", label: "Location" },
              ].map(t => (
                <button
                  key={t.value || "all"}
                  onClick={() => updateFilter("type_transaction", t.value)}
                  className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    filters.type_transaction === t.value
                      ? "bg-white text-indigo-600 shadow-sm"
                      : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Rechercher..."
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <input
              type="text"
              placeholder="Ville ou quartier"
              value={filters.ville}
              onChange={(e) => updateFilter("ville", e.target.value)}
              className="px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-200 focus:outline-none focus:border-indigo-500 min-w-[150px]"
              list="villes-list"
            />
            <datalist id="villes-list">
              <option value="Dakar" />
              <option value="Thiès" />
              <option value="Saint-Louis" />
              <option value="Mbour" />
              <option value="Ziguinchor" />
            </datalist>

            <select
              value={filters.type_bien}
              onChange={(e) => updateFilter("type_bien", e.target.value)}
              className="px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">Tous types</option>
              <option value="appartement">Appartement</option>
              <option value="villa">Villa</option>
              <option value="terrain">Terrain</option>
              <option value="bureau">Bureau</option>
              <option value="maison">Maison</option>
            </select>

            <input
              type="number"
              min="0"
              placeholder="Prix min"
              value={filters.prix_min}
              onChange={(e) => updateFilter("prix_min", e.target.value)}
              className="px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-200 focus:outline-none focus:border-indigo-500 w-[120px]"
            />

            <input
              type="number"
              min="0"
              placeholder="Prix max"
              value={filters.prix_max}
              onChange={(e) => updateFilter("prix_max", e.target.value)}
              className="px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-200 focus:outline-none focus:border-indigo-500 w-[120px]"
            />

            <select
              value={filters.chambres}
              onChange={(e) => updateFilter("chambres", e.target.value)}
              className="px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">Chambres</option>
              <option value="1">1+</option>
              <option value="2">2+</option>
              <option value="3">3+</option>
              <option value="4">4+</option>
            </select>

            {hasFilters && (
              <button
                onClick={resetFilters}
                className="px-4 py-2.5 text-sm text-gray-500 hover:text-gray-900 flex items-center gap-1"
              >
                <span className="text-lg">×</span> Réinit.
              </button>
            )}

            <div className="flex items-center bg-gray-100 rounded-xl p-1 border border-gray-200 ml-auto">
              <button
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  viewMode === "list" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500"
                }`}
              >
                <LayoutGrid size={16} />
                <span className="hidden sm:inline">Liste</span>
              </button>
              <button
                onClick={() => setViewMode("map")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  viewMode === "map" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500"
                }`}
              >
                <MapIcon size={16} />
                <span className="hidden sm:inline">Carte</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Compteur */}
      <section className="max-w-7xl mx-auto px-6 py-4">
        <p className="text-sm text-gray-500">{properties.length} bien(s) trouvé(s)</p>
      </section>

      {/* Contenu */}
      <section className="max-w-7xl mx-auto px-6 pb-12">
        {properties.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            Aucun bien ne correspond à vos critères.
          </div>
        ) : viewMode === "list" ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {properties.map((property: any, index: number) => (
              <motion.div
                key={property.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
                className="group relative bg-white rounded-2xl overflow-hidden border border-gray-200 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <Link href={`/biens/${property.id}`} className="block">
                  <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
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
                        <Building2 size={48} className="text-gray-300" />
                      </div>
                    )}
                    <div className="absolute top-3 right-3 z-10">
                      {property.status !== "disponible" && <BadgeStatut status={property.status} />}
                    </div>
                    
                    <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />
                      <div className="absolute bottom-3 left-3 text-white font-semibold capitalize">
                      {property.type_transaction === "location" && (
                        <span className="mr-2 bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full align-middle">À louer</span>
                      )}
                      {property.type_bien}
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="text-indigo-600 font-bold text-lg mb-1">
                      {/* {Number(property.prix).toLocaleString()} <span className="text-sm font-normal text-gray-400">FCFA</span> */}
                      <Prix montant={property.prix} className="text-lg font-bold text-primary" />

                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors line-clamp-1">
                      {property.titre}
                    </h3>
                    <div className="flex items-center gap-1 text-gray-400 text-sm mb-4">
                      <MapPin size={14} />
                      {property.localisation?.quartier ? `${property.localisation.quartier}, ` : ''}
                      {property.localisation?.ville}
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-500 border-t border-gray-100 pt-4">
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

                                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isAuthenticated) {
                      setLoginModalOpen(true);
                      return;
                    }
                    toggleFavori.mutate(property.id);
                  }}
                  disabled={toggleFavori.isPending}
                  className={`absolute top-3 left-3 w-8 h-8 bg-white/80 backdrop-blur rounded-full flex items-center justify-center transition-all z-20 hover:bg-white ${
                    property.est_favori
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-100"
                  }`}
                >
                  <Heart
                    size={16}
                    className={`transition-colors ${
                      property.est_favori
                        ? "text-red-500 fill-red-500"
                        : "text-gray-400 hover:text-red-500 hover:fill-red-500"
                    }`}
                  />
                </button>

                 <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log("Click sur comparer pour le bien:", property.id);
                    toggleBien(property.id);
                  }}
                  className={`absolute top-3 left-12 w-8 h-8 bg-white/80 backdrop-blur rounded-full flex items-center justify-center z-20 transition-all hover:bg-white ${
                    compareIds.includes(property.id) 
                      ? "bg-primary text-white opacity-100" 
                      : "text-gray-600 opacity-0 group-hover:opacity-100"
                  }`}
                  title="Ajouter au comparateur"
                >
                  <Scale size={14} />
                </button>
              </motion.div>
            ))}
          </div>
        ) : (
          <MapView properties={properties} />
        )}
      </section>
    </main>
  );
}