"use client";

import { motion } from "framer-motion";
import { useInView } from "framer-motion";
import { useRef } from "react";
import { ArrowRight, Home } from "lucide-react";
import Link from "next/link";

export default function CTA() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section className="py-24 bg-surface" ref={ref}>
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="relative bg-gradient-to-br from-primary to-purple-600 rounded-3xl p-12 lg:p-16 text-center overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />

          <div className="relative z-10">
            <Home className="text-white/80 mx-auto mb-6" size={48} />
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Prêt à trouver votre <span className="text-white/90">Wuro</span> ?
            </h2>
            <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
              Rejoignez des milliers de Sénégalais qui ont trouvé leur foyer idéal grâce à Wuro Am.
            </p>
            <Link href="/biens">
              <button className="inline-flex items-center gap-2 bg-white text-primary hover:bg-white/90 px-8 py-4 rounded-full font-semibold transition-all">
                Commencer maintenant <ArrowRight size={20} />
              </button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}