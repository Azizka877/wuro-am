"use client";

import { motion } from "framer-motion";
import { useInView } from "framer-motion";
import { useRef } from "react";
import { ShieldCheck, HandshakeIcon, Headset, TrendingUp, MapPin } from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "Biens vérifiés",
    description:
      "Chaque bien est visité et vérifié par nos agents basés à Dakar avant mise en ligne. Pas de mauvaise surprise.",
    color: "bg-blue-100 text-blue-600",
  },
  {
    icon: HandshakeIcon,
    title: "Sans intermédiaire",
    description:
      "Contact direct avec le propriétaire. Pas de frais cachés, pas de commission abusive sur vos biens immobiliers.",
    color: "bg-green-100 text-green-600",
  },
  {
    icon: Headset,
    title: "Support local",
    description:
      "Notre équipe basée à Dakar vous accompagne à chaque étape, en français, wolof ou pulaar.",
    color: "bg-amber-100 text-amber-600",
  },
  {
    icon: TrendingUp,
    title: "Meilleur prix",
    description:
      "Négociez directement avec le propriétaire et obtenez le meilleur rapport qualité-prix au Sénégal.",
    color: "bg-purple-100 text-purple-600",
  },
];

export default function Features() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section className="py-24 bg-surface" ref={ref}>
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
            Pourquoi choisir <span className="text-gradient">Wuro Am</span> ?
          </h2>
          <p className="text-secondary max-w-xl mx-auto">
            La plateforme immobilière de référence au Sénégal, conçue pour vous trouver votre foyer idéal.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="bg-white rounded-2xl p-8 border border-border hover:shadow-lg transition-all text-center"
            >
              <div
                className={`w-14 h-14 ${feature.color} rounded-2xl flex items-center justify-center mx-auto mb-6`}
              >
                <feature.icon size={28} />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-3">
                {feature.title}
              </h3>
              <p className="text-secondary text-sm leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}