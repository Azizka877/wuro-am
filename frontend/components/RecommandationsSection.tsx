"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { MapPin, Home, Sparkles } from "lucide-react";
import { useRecommandations } from "@/hooks/use-recommandations";
import { useAuthStore } from "@/stores/auth-store";
import { Prix } from "./Prix";

export default function RecommandationsSection() {
  const { isAuthenticated } = useAuthStore();
  const { data: biens, isLoading } = useRecommandations(isAuthenticated);

  if (!isAuthenticated) return null;
  if (isLoading) return <RecommandationsSkeleton />;
  if (!biens || biens.length === 0) return null;

  return (
    <section className="py-12 bg-surface">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles size={20} className="text-primary" />
          <h2 className="text-xl font-bold text-foreground">Recommandés pour vous</h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {biens.map((bien, idx) => (
            <motion.div
              key={bien.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Link
                href={`/biens/${bien.id}`}
                className="group block bg-white rounded-2xl overflow-hidden border border-border hover:shadow-lg transition-all"
              >
                <div className="relative aspect-[16/10] bg-surface overflow-hidden">
                  {bien.image_principale ? (
                    <Image
                      src={bien.image_principale}
                      alt={bien.titre}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Home size={32} className="text-muted/30" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 bg-primary/90 text-white text-xs font-medium rounded-full">
                      {bien.type_bien}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-primary font-bold text-lg">
                    <Prix montant={bien.prix} className="text-xl font-bold text-emerald-600" />
                  </div>
                  <h3 className="font-medium text-foreground mt-1 line-clamp-1 group-hover:text-primary transition-colors">
                    {bien.titre}
                  </h3>
                  <div className="flex items-center gap-1 text-muted text-xs mt-2">
                    <MapPin size={12} />
                    {bien.localisation?.quartier ? `${bien.localisation.quartier}, ` : ''}
                    {bien.localisation?.ville}
                  </div>
                  <div className="flex items-center gap-3 mt-3 text-xs text-muted">
                    <span>{bien.surface} m²</span>
                    <span>•</span>
                    <span>{bien.chambres} ch.</span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function RecommandationsSkeleton() {
  return (
    <section className="py-12 bg-surface">
      <div className="max-w-7xl mx-auto px-6">
        <div className="h-6 w-48 bg-gray-200 rounded animate-pulse mb-6" />
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl overflow-hidden border border-border">
              <div className="aspect-[16/10] bg-gray-200 animate-pulse" />
              <div className="p-4 space-y-2">
                <div className="h-5 w-24 bg-gray-200 rounded animate-pulse" />
                <div className="h-4 w-full bg-gray-200 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}