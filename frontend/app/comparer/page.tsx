"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  Check,
  MapPin,
  Ruler,
  Scale,
  Share,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useBiens } from "@/hooks/use-biens";
import { useCompareStore } from "@/stores/compare-store";
import { Prix } from "@/components/Prix";
import type { Bien } from "@/types/bien";

/* ────────────────────────── Helpers ────────────────────────── */

/** ⚠️ Nom de champ à confirmer via le grep serializer — adapter ICI si besoin. */
function photoDe(b: Bien): string | null {
  return b.image_principale ?? null;
}

/** L'API sérialise le DecimalField en string → repasse en number pour comparer. */
function prixNumerique(b: Bien): number {
  const n = parseFloat(String(b.prix));
  return Number.isFinite(n) ? n : 0;
}

/** Valeur ou « — » si vide ; formate les nombres au format français. */
function afficher(v: string | number | null | undefined, suffixe = ""): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  const base =
    Number.isFinite(n) && String(v).trim() !== ""
      ? new Intl.NumberFormat("fr-FR").format(n)
      : String(v);
  return base + suffixe;
}

const STATUTS: Record<string, { label: string; classes: string }> = {
  disponible: { label: "Disponible", classes: "bg-emerald-100 text-emerald-800" },
  en_negociation: { label: "En négociation", classes: "bg-sky-100 text-sky-800" },
  reserve: { label: "Réservé", classes: "bg-amber-100 text-amber-800" },
  vendu: { label: "Vendu", classes: "bg-red-100 text-red-800" },
  loue: { label: "Loué", classes: "bg-red-100 text-red-800" },
};

function badgeStatut(status: string): { label: string; classes: string } {
  return STATUTS[status] ?? { label: status, classes: "bg-gray-100 text-gray-600" };
}



const TRANSACTIONS: Record<string, { label: string; classes: string }> = {
  vente: { label: "Vente", classes: "bg-violet-100 text-violet-800" },
  location: { label: "Location", classes: "bg-sky-100 text-sky-800" },
  confirme: { label: "Confirmé", classes: "bg-emerald-100 text-emerald-800" },
  annule: { label: "Annulé", classes: "bg-gray-100 text-gray-600" },
  termine: { label: "Terminé", classes: "bg-gray-100 text-gray-600" },
};

function badgeTransaction(type: string | undefined): { label: string; classes: string } {
  if (!type) return { label: "—", classes: "bg-gray-100 text-gray-600" };
  return TRANSACTIONS[type] ?? { label: String(type), classes: "bg-gray-100 text-gray-600" };
}

function CelluleCritere({ children }: { children: ReactNode }) {
  return (
    <td className="sticky left-0 z-10 w-48 bg-white p-4 align-middle text-sm font-medium text-gray-500 shadow-[2px_0_0_0_#f3f4f6]">
      {children}
    </td>
  );
}

/* ────────────────────────── États ────────────────────────── */

function ComparateurSkeleton() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <div className="h-8 w-52 animate-pulse rounded bg-gray-200" />
      <div className="mt-8 h-96 animate-pulse rounded-xl bg-gray-100" />
    </main>
  );
}

function ComparateurVide() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-24 text-center">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
        <Scale size={28} className="text-gray-400" />
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Aucun bien à comparer</h1>
      <p className="mx-auto mt-3 max-w-md text-gray-500">
        Ajoutez jusqu&apos;à 4 biens depuis les annonces avec le bouton « Comparer », puis
        revenez sur cette page pour les voir côte à côte.
      </p>
      <Link
        href="/biens"
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
      >
        Parcourir les annonces
        <ArrowRight size={16} />
      </Link>
    </main>
  );
}

function ComparateurErreur({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-24 text-center">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
        <AlertTriangle size={28} className="text-red-500" />
      </div>
      <h1 className="text-xl font-bold text-gray-900">Impossible de charger les biens</h1>
      <p className="mx-auto mt-3 max-w-md text-gray-500">
        Une erreur est survenue lors du chargement des biens sélectionnés. Vérifiez votre
        connexion, puis réessayez.
      </p>
      <button
        onClick={onRetry}
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
      >
        Réessayer
      </button>
    </main>
  );
}

/* ────────────────────────── Contenu ────────────────────────── */

function ComparateurContenu() {
   const ids = useCompareStore((s) => s.ids);
  const removeBien = useCompareStore((s) => s.removeBien);
  const clear = useCompareStore((s) => s.clear);
  const [lienCopie, setLienCopie] = useState(false);

  // Garanti non vide : le parent ne monte ce composant que si ids.length > 0.
  const { data, isLoading, isError, refetch } = useBiens({ ids: ids.join(",") });
  const biens = data?.results ?? [];

  const manquants = ids.length - biens.length;
  const meilleurPrixId =
    biens.length >= 2
      ? biens.reduce((min, b) => (prixNumerique(b) < prixNumerique(min) ? b : min)).id
      : null;
   
  // Construit le lien partageable et le copie dans le presse-papiers.
  async function partagerComparaison() {
    const url = `${window.location.origin}/comparer?ids=${ids.join(",")}`;
    try {
      await navigator.clipboard.writeText(url);
      setLienCopie(true);
      setTimeout(() => setLienCopie(false), 2500);
    } catch {
      console.warn("Copie impossible (contexte non sécurisé ?) :", url);
    }
  }


  if (isError) return <ComparateurErreur onRetry={() => refetch()} />;
  if (isLoading) return <ComparateurSkeleton />;

  // Sélection valable mais plus rien côté API (annonces toutes retirées).
  if (biens.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
          <AlertTriangle size={28} className="text-amber-500" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">Votre sélection n&apos;est plus disponible</h1>
        <p className="mx-auto mt-3 max-w-md text-gray-500">
          Les biens que vous aviez sélectionnés ne sont plus publiés. Videz la comparaison
          et choisissez de nouvelles annonces.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
           <div className="flex items-center gap-2">
          <button
            onClick={partagerComparaison}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {lienCopie ? <Check size={16} className="text-emerald-600" /> : <Share2 size={16} />}
            {lienCopie ? "Lien copié !" : "Partager"}
          </button>
          <button
            onClick={clear}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <Trash2 size={16} />
            Vider la comparaison
          </button>
        </div>
          <Link
            href="/biens"
            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
          >
            Parcourir les annonces
            <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      {/* En-tête */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
            <Scale size={24} className="text-gray-700" />
            Comparateur
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {biens.length} bien{biens.length > 1 ? "s" : ""} sur 4 maximum — retirez-en un
            à tout moment avec la croix.
          </p>
        </div>
        <button
          onClick={clear}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <Trash2 size={16} />
          Vider la comparaison
        </button>
      </div>

      {/* Annonces disparues de la sélection */}
      {manquants > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {manquants} bien{manquants > 1 ? "s" : ""} de votre sélection n&apos;apparai
          {manquants > 1 ? "ssent" : "t"} plus dans les résultats (annonce retirée ?).
        </div>
      )}

      {/* Tableau de comparaison */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table
          className="w-full table-fixed border-collapse text-left"
          style={{ minWidth: `${12 + biens.length * 15}rem` }}
        >
          <thead>
            <tr className="border-b border-gray-200">
              <th className="sticky left-0 z-10 w-48 bg-white p-4 align-bottom text-xs font-medium uppercase tracking-wide text-gray-400 shadow-[2px_0_0_0_#f3f4f6]">
                Critères
              </th>
              {biens.map((b) => {
                const photo = photoDe(b);
                return (
                  <th key={b.id} className="p-4 align-top">
                    <div className="relative">
                      <button
                        onClick={() => removeBien(b.id)}
                        title="Retirer de la comparaison"
                        className="absolute right-2 top-2 z-10 rounded-full bg-white/90 p-1.5 text-gray-500 shadow-sm hover:bg-red-50 hover:text-red-600"
                      >
                        <X size={14} />
                      </button>
                      <div className="h-36 w-full overflow-hidden rounded-lg bg-gray-100">
                        {photo ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={photo}
                            alt={b.titre}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-gray-400">
                            <Building2 size={28} />
                          </div>
                        )}
                      </div>
                      <h3 className="mt-2 line-clamp-2 text-sm font-semibold text-gray-900">
                        {b.titre}
                      </h3>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {/* Prix */}
            <tr>
              <CelluleCritere>Prix</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <div className="flex flex-wrap items-center gap-2">
                    <Prix montant={b.prix}  className="text-base font-bold text-primary"/>
                    {meilleurPrixId === b.id && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Meilleur prix
                      </span>
                    )}
                  </div>
                </td>
              ))}
            </tr>
            {/* Localisation */}
            <tr>
              <CelluleCritere>Localisation</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <div className="flex items-center gap-1.5 text-sm text-gray-700">
                    <MapPin size={15} className="shrink-0 text-gray-400" />
                    {b.localisation?.ville ?? "—"}
                  </div>
                </td>
              ))}
            
            </tr>
              {/* Quartier */}
            <tr>
              <CelluleCritere>Quartier</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <span className="text-sm text-gray-700">{b.localisation?.quartier || "—"}</span>
                </td>
              ))}
            </tr>
                        {/* Prix moyen au m² du quartier (guide caché 5 min côté API) */}
            <tr>
              <CelluleCritere>Prix moyen / m²</CelluleCritere>
              {biens.map((b) => {
                const qd = b.localisation?.quartier_details;
                return (
                  <td key={b.id} className="p-4 align-middle">
                    {qd?.prix_moyen_m2 ? (
                      <Prix montant={qd.prix_moyen_m2} className="text-sm font-semibold text-gray-700" />
                    ) : (
                      <span className="text-sm text-gray-400">Guide indisponible</span>
                    )}
                  </td>
                );
              })}
            </tr>
            {/* Type de bien */}
            <tr>
              <CelluleCritere>Type de bien</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <span className="text-sm capitalize text-gray-700">{b.type_bien}</span>
                </td>
              ))}
            </tr>
            {/* Transaction */}
            <tr>
              <CelluleCritere>Transaction</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${badgeTransaction(b.type_transaction).classes}`}
                  >
                    {badgeTransaction(b.type_transaction).label}
                  </span>
                </td>
              ))}
            </tr>
            {/* Chambres */}
            <tr>
              <CelluleCritere>Chambres</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <div className="flex items-center gap-1.5 text-sm text-gray-700">
                    <BedDouble size={15} className="shrink-0 text-gray-400" />
                    {afficher(b.chambres)}
                  </div>
                </td>
              ))}
            </tr>
            {/* Salles de bain */}
            <tr>
              <CelluleCritere>Salles de bain</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <div className="flex items-center gap-1.5 text-sm text-gray-700">
                    <Bath size={15} className="shrink-0 text-gray-400" />
                    {afficher(b.salles_de_bain)}
                  </div>
                </td>
              ))}
            </tr>
            {/* Superficie */}
            <tr>
              <CelluleCritere>Superficie</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <div className="flex items-center gap-1.5 text-sm text-gray-700">
                    <Ruler size={15} className="shrink-0 text-gray-400" />
                    {afficher(b.surface, " m²")}
                  </div>
                </td>
              ))}
            </tr>
            {/* Statut */}
            <tr>
              <CelluleCritere>Statut</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${badgeStatut(b.status).classes}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                    {badgeStatut(b.status).label}
                  </span>
                </td>
              ))}
            </tr>
            {/* Agent */}
            <tr>
              <CelluleCritere>Agent</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <div className="text-sm font-medium text-gray-900">{b.agent_nom || "—"}</div>
                  <div
                    className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium ${
                      b.agent_verification === "verifie" ? "text-emerald-700" : "text-gray-400"
                    }`}
                  >
                    <BadgeCheck size={14} />
                    {b.agent_verification === "verifie" ? "Agent vérifié" : "Non vérifié"}
                  </div>
                </td>
              ))}
            </tr>
            {/* Actions */}
            <tr>
              <CelluleCritere>Actions</CelluleCritere>
              {biens.map((b) => (
                <td key={b.id} className="p-4 align-middle">
                  <div className="flex flex-col items-stretch gap-2">
                    <Link
                      href={`/biens/${b.id}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium text-white hover:bg-gray-800"
                    >
                      Voir la fiche
                      <ArrowRight size={14} />
                    </Link>
                    <button
                      onClick={() => removeBien(b.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50"
                    >
                      <X size={14} />
                      Retirer
                    </button>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}

/* ────────────────────────── Page ────────────────────────── */

export default function ComparateurPage() {
  const ids = useCompareStore((s) => s.ids);
  const hydrated = useCompareStore((s) => s.hydrated);
  const definirIds = useCompareStore((s) => s.definirIds);
  const [fusionFaite, setFusionFaite] = useState(false);

  // One-shot : si un lien partagé ?ids=1,2,3 est ouvert, on pousse la sélection
  // dans le store (source de vérité), puis on nettoie l'URL.
  useEffect(() => {
    if (fusionFaite) return;
    setFusionFaite(true);

    const param = new URLSearchParams(window.location.search).get("ids");
    if (!param) return;

    // L'URL est une entrée utilisateur : chiffres seuls, dédoublonnés, 4 max.
    // definirIds ré-impose ses invariants derrière nous.
    const urls = param
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s))
      .map(Number)
      .filter((n) => n > 0 && Number.isInteger(n));
    const uniques = Array.from(new Set(urls)).slice(0, 4);
    if (uniques.length > 0) definirIds(uniques);

    window.history.replaceState(null, "", "/comparer");
  }, [fusionFaite, definirIds]);

  // Le store signale lui-même sa réhydratation (onRehydrateStorage).
  if (!hydrated) return <ComparateurSkeleton />;
  if (ids.length === 0) return <ComparateurVide />;
  return <ComparateurContenu />;
}