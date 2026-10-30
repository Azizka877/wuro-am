"use client";

import { motion } from "framer-motion";
import { useInView } from "framer-motion";
import { useRef } from "react";
import { Search, Eye, MessageCircle, Key } from "lucide-react";

const steps = [
  {
    icon: Search,
    title: "Recherchez",
    description: "Filtrez par type de bien, localisation et budget pour trouver votre match parfait.",
  },
  {
    icon: Eye,
    title: "Visitez",
    description: "Prenez rendez-vous pour visiter le bien avec l'un de nos agents ou directement avec le propriétaire.",
  },
  {
    icon: MessageCircle,
    title: "Négociez",
    description: "Discutez directement avec le propriétaire et négociez les meilleures conditions.",
  },
  {
    icon: Key,
    title: "Acquérez",
    description: "Finalisez l'achat ou la location avec l'accompagnement de notre équipe juridique.",
  },
];

export default function HowItWorks() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section className="py-24 bg-white" ref={ref}>
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
            Comment ça <span className="text-gradient">marche</span> ?
          </h2>
          <p className="text-secondary max-w-xl mx-auto">
            4 étapes simples pour trouver votre bien immobilier idéal au Sénégal.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-4 gap-8 relative">
          {/* Connection line */}
          <div className="hidden md:block absolute top-12 left-[12.5%] right-[12.5%] h-0.5 bg-border" />

          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: index * 0.15 }}
              className="relative text-center"
            >
              <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 relative z-10 border-4 border-white">
                <step.icon className="text-primary" size={32} />
              </div>
              <div className="text-sm font-bold text-primary mb-2">Étape {index + 1}</div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{step.title}</h3>
              <p className="text-secondary text-sm">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}