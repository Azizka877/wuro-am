"use client";

import { motion } from "framer-motion";
import { Phone, Mail, MapPin, Clock, Send, MessageCircle } from "lucide-react";
import { useState } from "react";
import { useEnvoyerContact } from "@/hooks/use-contact";
import { extractApiError } from "@/lib/api-errors";
import PhoneField from "@/components/PhoneField";
import { isValidPhoneNumber } from "react-phone-number-input";

export default function ContactPage() {
    const [form, setForm] = useState({ nom: "", email: "", telephone: "", sujet: "", message: "" });

  const envoyerContact = useEnvoyerContact();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPhoneNumber(form.telephone)) {
      return; // le PhoneField affiche déjà l'indication rouge
    }
    envoyerContact.mutate(form, {
      onSuccess: () =>
        setForm({ nom: "", email: "", telephone: "", sujet: "", message: "" }),
    });
  };

  return (
    <main className="min-h-screen bg-surface">
      {/* Header */}
      <section className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-12 text-center">
          <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-3">
            Contactez <span className="text-gradient">Wuro Am</span>
          </h1>
          <p className="text-secondary max-w-xl mx-auto">
            Notre équipe basée à Dakar vous répond du lundi au samedi, en français, wolof ou pulaar.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-[1fr_400px] gap-12">
          {/* Formulaire */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-2xl p-8 border border-border"
          >
            <h2 className="text-xl font-semibold text-foreground mb-6">
              Envoyez-nous un message
            </h2>

            {envoyerContact.isSuccess ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-accent/10 text-accent rounded-xl p-6 text-center"
              >
                <Send size={32} className="mx-auto mb-3" />
                <p className="font-medium">Message envoyé avec succès !</p>
                <p className="text-sm mt-1 opacity-80">Nous vous répondrons sous 24h.</p>
                <button
                  type="button"
                  onClick={() => envoyerContact.reset()}
                  className="mt-4 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
                >
                  Envoyer un autre message
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                  {envoyerContact.isError && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {extractApiError(envoyerContact.error)}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Nom complet</label>
                    <input
                      required
                      type="text"
                      value={form.nom}
                      onChange={(e) => setForm({ ...form, nom: e.target.value })}
                      className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                      placeholder="Votre nom"
                    />
                  </div>
                  <div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Téléphone</label>
                    <PhoneField
                      value={form.telephone}
                      onChange={(tel) => setForm({ ...form, telephone: tel })}
                    />
                  </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Email</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                    placeholder="vous@exemple.sn"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Sujet</label>
                  <select
                    value={form.sujet}
                    required
                    onChange={(e) => setForm({ ...form, sujet: e.target.value })}
                    className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm appearance-none"
                  >
                    <option value="">Choisir un sujet</option>
                    <option value="acheter">Je veux acheter un bien</option>
                    <option value="vendre">Je veux vendre un bien</option>
                    <option value="louer">Je veux louer un bien</option>
                    <option value="autre">Autre demande</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Message</label>
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm resize-none"
                    placeholder="Décrivez votre projet..."
                  />
                </div>
                   <button
                  type="submit"
                  disabled={envoyerContact.isPending}
                  className="w-full py-3 bg-primary hover:bg-primary-hover text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send size={16} className={envoyerContact.isPending ? "animate-pulse" : ""} />
                  {envoyerContact.isPending ? "Envoi en cours..." : "Envoyer le message"}
                </button>
              </form>
            )}
          </motion.div>

          {/* Infos contact */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-2xl p-6 border border-border">
              <h3 className="font-semibold text-foreground mb-4">Nos coordonnées</h3>
              <div className="space-y-4">
                <a href="tel:+221770000000" className="flex items-center gap-3 text-secondary hover:text-primary transition-colors group">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Phone size={18} className="text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">Téléphone</div>
                    <div className="text-sm">+221 77 000 00 00</div>
                  </div>
                </a>
                <a href="mailto:contact@wuroam.sn" className="flex items-center gap-3 text-secondary hover:text-primary transition-colors group">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Mail size={18} className="text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">Email</div>
                    <div className="text-sm">contact@wuroam.sn</div>
                  </div>
                </a>
                <div className="flex items-center gap-3 text-secondary">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                    <MapPin size={18} className="text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">Adresse</div>
                    <div className="text-sm">Dakar, Sénégal</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-secondary">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                    <Clock size={18} className="text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">Horaires</div>
                    <div className="text-sm">Lun - Sam : 8h - 19h</div>
                  </div>
                </div>
              </div>
            </div>

            {/* WhatsApp CTA */}
            <a 
              href="https://wa.me/221770000000"
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white hover:shadow-lg hover:shadow-emerald-500/20 transition-all"
            >
              <div className="flex items-center gap-3 mb-2">
                <MessageCircle size={24} />
                <span className="font-semibold">WhatsApp</span>
              </div>
              <p className="text-sm text-white/80">
                Réponse rapide garantie. Discutez directement avec un agent.
              </p>
            </a>
          </motion.div>
        </div>
      </div>
    </main>
  );
}