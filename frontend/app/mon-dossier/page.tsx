"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, FileUp, Loader2, Trash2 } from "lucide-react";
import { useAjouterDocument, useMajDossier, useMonDossier, useSupprimerDocument } from "@/hooks/use-dossier";

const TYPES = [
  { value: "cni", label: "CNI / Pièce d'identité", obligatoire: true },
  { value: "bulletin_salaire", label: "Bulletin de salaire", obligatoire: true },
  { value: "contrat_travail", label: "Contrat de travail", obligatoire: false },
  { value: "cni_garant", label: "CNI du garant", obligatoire: false },
  { value: "autre", label: "Autre justificatif", obligatoire: false },
];

export default function MonDossierPage() {
  const { data: dossier, isLoading } = useMonDossier();
  const maj = useMajDossier();
  const ajouter = useAjouterDocument();
  const supprimer = useSupprimerDocument();

  const [profession, setProfession] = useState("");
  const [employeur, setEmployeur] = useState("");
  const [revenu, setRevenu] = useState("");
  const [typeChoisi, setTypeChoisi] = useState("cni");
  const [fichier, setFichier] = useState<File | null>(null);
  const [initialise, setInitialise] = useState(false);

  // Préremplir le formulaire une seule fois quand le dossier arrive
  if (dossier && !initialise) {
    setProfession(dossier.profession ?? "");
    setEmployeur(dossier.employeur ?? "");
    setRevenu(dossier.revenu_mensuel != null ? String(dossier.revenu_mensuel) : "");
    setInitialise(true);
  }

  if (isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin" />
      </main>
    );
  }

  const enregistrerInfos = () => {
    maj.mutate({
      profession,
      employeur,
      revenu_mensuel: revenu ? Number(revenu) : null,
    });
  };

  const televerser = () => {
    if (!fichier) return;
    ajouter.mutate({ type: typeChoisi, fichier }, {
      onSuccess: () => setFichier(null),
    });
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Mon dossier de location</h1>
        <p className="mt-1 text-sm text-slate-500">
          Remplis-le une fois — il accompagnera chacune de tes candidatures.
        </p>

        {/* Complétude */}
        <div className={`mt-6 rounded-2xl border p-5 ${dossier?.complet ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
          <div className="flex items-center gap-2">
            {dossier?.complet
              ? <CheckCircle2 size={20} className="text-emerald-600" />
              : <Circle size={20} className="text-amber-600" />}
            <span className={`font-semibold ${dossier?.complet ? "text-emerald-800" : "text-amber-800"}`}>
              {dossier?.complet ? "Dossier complet" : "Dossier incomplet"}
            </span>
          </div>
          {!dossier?.complet && (
            <p className="mt-2 text-sm text-amber-700">
              Il manque : {dossier?.documents_manquants.map((m) =>
                m === "cni" ? "la CNI" : "un justificatif de revenu"
              ).join(" et ")}.
            </p>
          )}
        </div>

        {/* Informations */}
        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-900">Informations</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <input value={profession} onChange={(e) => setProfession(e.target.value)}
              placeholder="Profession" aria-label="Profession"
              className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm focus:outline-none focus:border-primary" />
            <input value={employeur} onChange={(e) => setEmployeur(e.target.value)}
              placeholder="Employeur" aria-label="Employeur"
              className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm focus:outline-none focus:border-primary" />
            <input value={revenu} onChange={(e) => setRevenu(e.target.value)} inputMode="numeric"
              placeholder="Revenu mensuel (FCFA)" aria-label="Revenu mensuel"
              className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm focus:outline-none focus:border-primary" />
          </div>
          <button type="button" onClick={enregistrerInfos} disabled={maj.isPending}
            className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50">
            {maj.isPending ? "Enregistrement…" : "Enregistrer"}
          </button>
        </section>

        {/* Documents */}
        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-900">Documents</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <select value={typeChoisi} onChange={(e) => setTypeChoisi(e.target.value)} aria-label="Type de document"
              className="rounded-xl border border-border bg-white px-3 py-2.5 text-sm">
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}{t.obligatoire ? " *" : ""}</option>)}
            </select>
            <input type="file" accept="image/*,.pdf" onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
              aria-label="Choisir un fichier" className="text-sm" />
            <button type="button" onClick={televerser} disabled={!fichier || ajouter.isPending}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50">
              {ajouter.isPending ? <Loader2 size={15} className="animate-spin" /> : <FileUp size={15} />} Téléverser
            </button>
          </div>

          <ul className="mt-5 divide-y divide-slate-100">
            {dossier?.documents.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{doc.type_display}</p>
                  <p className="truncate text-xs text-slate-400">{doc.nom}</p>
                </div>
                <div className="flex items-center gap-3">
                  <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary hover:underline">
                    Voir
                  </a>
                  <button type="button" onClick={() => supprimer.mutate(doc.id)} aria-label={`Supprimer ${doc.type_display}`}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50">
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
            {dossier?.documents.length === 0 && (
              <li className="py-3 text-sm text-slate-400">Aucun document pour l&apos;instant.</li>
            )}
          </ul>
        </section>

        <p className="mt-6 text-xs leading-5 text-slate-400">
          Tes documents ne sont visibles que par toi — et par les bailleurs des biens où tu
          candidateras explicitement. <Link href="/" className="text-primary hover:underline">Retour à l&apos;accueil</Link>
        </p>
      </div>
    </main>
  );
}