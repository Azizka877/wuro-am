// components/CompareBar.tsx
"use client";

import { useEffect, useState } from "react";
import { useCompareStore } from "@/stores/compare-store";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { X, BarChart3 } from "lucide-react";

export default function CompareBar() {
  const { ids, removeBien, clear } = useCompareStore();
  const [mounted, setMounted] = useState(false);

  // Empêche l'erreur d'hydration Next.js
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {ids.length > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-0 left-0 right-0 z-[60] bg-white border-t border-border shadow-2xl"
        >
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <BarChart3 size={20} className="text-primary" />
              {ids.length} bien(s) sélectionné(s) (Max 4)
            </div>

            <div className="flex items-center gap-3">
              <button onClick={clear} className="text-sm text-muted hover:text-foreground">
                Vider
              </button>
              <Link
                href={`/comparer?ids=${ids.join(",")}`}
                className="px-6 py-2.5 bg-primary text-white rounded-full text-sm font-medium hover:bg-primary-hover transition-colors"
              >
                Comparer maintenant
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}