"use client";

import { useEffect, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays, CalendarCheck2, CheckCircle2, Clock3,
  CreditCard, Loader2, Phone,
} from "lucide-react";

import { useMaDemande } from "@/hooks/use-rendezvous";
import { useInitierPaiement } from "@/hooks/use-paiement";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { extractApiError } from "@/lib/api-errors";

interface DemandeVisiteCardProps {
  bienId: number;
  titreBien: string;
  cibleDesactivee?: boolean; // vendu/loué
  estMonBien?: boolean;      // propriétaire
}

export default function DemandeVisiteCard({
  bienId,
  titreBien,
  cibleDesactivee = false,
  estMonBien = false,
}: DemandeVisiteCardProps) {
  const { isAuthenticated, hydrated } = useAuthStore();
  const { setRegisterModalOpen, setRegisterAsAgent } = useUIStore();
  const { data: demande, isLoading: demandeEnChargement } = useMaDemande(bienId);
  const initier = useInitierPaiement();
  const queryClient = useQueryClient();

  const [etape, setEtape] = useState<"cta" | "formulaire" | "paiement">("cta");
  const [date, setDate] = useState("");
  const [heure, setHeure] = useState("");
  const [notes, setNotes] = useState("");
  const [telephone, setTelephone] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  const dateMin = new Date().toISOString().split("T")[0];

  // Navigation /biens/23 → /biens/8 : réinitialise tout état local résiduel
  useEffect(() => {
    setEtape("cta");
    setErreur(null);
    setDate(""); setHeure(""); setNotes(""); setTelephone("");
  }, [bienId]);

  const allerVersPaiement = (payload: { date: string; heure: string; notes?: string; telephone?: string }) => {
    initier.mutate(
      { bien_id: bienId, ...payload },
      {
        onSuccess: (data) => {
          window.location.href = data.invoice_url;   // ⬅️ PayDunya, puis retour ?ref=...
        },
        onError: (err) => setErreur(extractApiError(err)),
      }
    );
  };

  const handleCta = () => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      setRegisterAsAgent(false);
      setRegisterModalOpen(true);
      return;
    }
    setEtape("formulaire");
  };

  const handleContinuer = (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (!date || !heure) { setErreur("Choisissez une date et une heure."); return; }
    if (date < dateMin) { setErreur("La date ne peut pas être dans le passé."); return; }
    setEtape("paiement");
  };

  const handlePayer = (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    allerVersPaiement({
      date, heure,
      notes: notes.trim() || undefined,
      telephone: telephone.trim() || undefined,
    });
  };

  const reprendrePaiement = () => {
    setErreur(null);
    if (!demande?.date || !demande?.heure) return;
    allerVersPaiement({ date: demande.date, heure: demande.heure });
  };

  // ── Gardes d'affichage ────────────────────────────────────────────────
  if (cibleDesactivee || estMonBien) return null;

  const statut = demande?.statut;
  const demandeActive =
    isAuthenticated &&
    demande?.a_demande === true &&
    ["paiement_en_cours", "en_attente", "confirme"].includes(statut ?? "");
  const enAttenteDuServeur = isAuthenticated && demandeEnChargement;

  // ── Cartes d'état (survivent au F5 : tout vient du serveur) ───────────
  if (demandeActive) {
    if (statut === "confirme") {
      return (
        <Carte titre="Visite confirmée">
          <EnTete confirme />
          {demande?.date && demande?.heure && (
            <div className="mt-4 rounded-xl bg-green-50 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-green-800">
                <Clock3 size={15} /> Le {demande.date} à {demande.heure}
              </p>
            </div>
          )}
          <Texte>Votre visite pour <B>{titreBien}</B> est confirmée. Présentez-vous avec votre reçu.</Texte>
        </Carte>
      );
    }
    if (statut === "paiement_en_cours") {
      return (
        <Carte titre="Paiement en cours">
          <EnTete icone={<Clock3 size={22} className="text-amber-500" />} />
          {demande?.date && demande?.heure && (
            <p className="mt-3 text-sm text-slate-600">Créneau choisi : le {demande.date} à {demande.heure}</p>
          )}
          <Texte>Votre paiement n&apos;a pas encore été confirmé. Reprenez-le pour verrouiller votre créneau.</Texte>
          <button
            type="button"
            onClick={reprendrePaiement}
            disabled={initier.isPending}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {initier.isPending ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
            Reprendre le paiement (5 000 FCFA)
          </button>
          {erreur && <p role="alert" className="mt-3 text-sm text-red-600">{erreur}</p>}
        </Carte>
      );
    }
    return (
      <Carte titre="Demande envoyée">
        <EnTete />
        <Texte>
          Paiement reçu ✅ — l&apos;agent a reçu votre demande de visite pour <B>{titreBien}</B>.
          Elle apparaît comme «&nbsp;En attente&nbsp;» jusqu&apos;à sa confirmation.
        </Texte>
      </Carte>
    );
  }

  if (enAttenteDuServeur) {
    return (
      <div className="sticky top-6 rounded-2xl bg-white p-6 shadow-sm" aria-busy="true">
        <div className="flex items-center gap-3">
          <Loader2 size={18} className="animate-spin text-slate-400" />
          <div className="h-5 w-40 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="mt-6 h-11 w-full animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  // ── Étape 1 : CTA ──────────────────────────────────────────────────────
  return (
    <div className="sticky top-6 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900">Réserver une visite</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        Choisissez un créneau et réglez l&apos;acompte de 5 000 FCFA — remboursé si la visite n&apos;a pas lieu.
      </p>

      {etape === "cta" && (
        <button
          type="button"
          onClick={handleCta}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-800"
        >
          <CalendarDays size={17} />
          Choisir mes dates
        </button>
      )}

      {etape === "formulaire" && (
        <form onSubmit={handleContinuer} className="mt-6 space-y-4">
          {/* ... tes champs date / heure / notes IDENTIQUES à avant ... */}
          <div>
            <label htmlFor="rdv-date" className="block text-sm font-medium text-slate-700">Date souhaitée *</label>
            <input id="rdv-date" type="date" min={dateMin} value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-slate-900 focus:outline-none" />
          </div>
          <div>
            <label htmlFor="rdv-heure" className="block text-sm font-medium text-slate-700">Heure *</label>
            <input id="rdv-heure" type="time" value={heure}
              onChange={(e) => setHeure(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-slate-900 focus:outline-none" />
          </div>
          <div>
            <label htmlFor="rdv-notes" className="block text-sm font-medium text-slate-700">
              Message <span className="font-normal text-slate-400">(optionnel)</span>
            </label>
            <textarea id="rdv-notes" rows={3} value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex : disponible en fin de journée…"
              className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-slate-900 focus:outline-none" />
          </div>
          {erreur && <p role="alert" className="text-sm text-red-600">{erreur}</p>}
          <button type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-800">
            <CreditCard size={16} /> Continuer vers le paiement
          </button>
        </form>
      )}

      {etape === "paiement" && (
        <form onSubmit={handlePayer} className="mt-6 space-y-4">
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
            <p className="text-sm text-muted-foreground mb-1">Récapitulatif</p>
            <p className="font-semibold text-foreground text-sm">{titreBien}</p>
            <p className="text-sm text-slate-600 mt-1">Le {date} à {heure}</p>
            <p className="flex items-baseline gap-1 text-primary font-bold text-2xl mt-2">
              5 000 <span className="text-xs font-normal">FCFA</span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">Acompte remboursable si la visite n&apos;a pas lieu.</p>
          </div>
          <div>
            <label htmlFor="rdv-tel" className="block text-sm font-medium text-slate-700">
              Numéro Wave / Orange Money <span className="font-normal text-slate-400">(facultatif)</span>
            </label>
            <div className="relative">
              <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="rdv-tel" type="tel" value={telephone} onChange={(e) => setTelephone(e.target.value)}
                placeholder="77 000 00 00"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 px-4 py-2.5 text-sm focus:border-slate-900 focus:outline-none" />
            </div>
          </div>
          {erreur && <p role="alert" className="text-sm text-red-600">{erreur}</p>}
          <button type="submit" disabled={initier.isPending} aria-busy={initier.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50">
            {initier.isPending ? (<><Loader2 size={16} className="animate-spin" /> Préparation…</>)
                               : (<><CreditCard size={16} /> Payer 5 000 FCFA</>)}
          </button>
        </form>
      )}
    </div>
  );
}

// ── Petits helpers d'affichage (même fichier, en bas) ───────────────────
function Carte({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div className="sticky top-6 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">{titre}</h2>
      {children}
    </div>
  );
}
function EnTete({ confirme, icone }: { confirme?: boolean; icone?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mt-2">
      {icone ?? (confirme
        ? <CalendarCheck2 size={22} className="text-green-600" />
        : <CheckCircle2 size={22} className="text-green-600" />)}
    </div>
  );
}
function Texte({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm leading-6 text-slate-600">{children}</p>;
}
function B({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold">{children}</span>;
}