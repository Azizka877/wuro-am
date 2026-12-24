"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  AlertCircle, CheckCircle2, Clock3, FileCheck2, Upload, XCircle,
  type LucideIcon,
} from "lucide-react";

import { useSubmitVerification } from "@/hooks/use-verification";
import type { Verification } from "@/types/user";

/* ── Constantes : source unique (norme 5) ── */
const TAILLE_MAX_MO = 5;
const TAILLE_MAX_OCTETS = TAILLE_MAX_MO * 1024 * 1024;
const MIME_PREFIXES_ACCEPTES = ["image/", "application/pdf"];

type StatutCanonique = "approuve" | "en_attente" | "rejete";

function statutCanonique(statut?: string): StatutCanonique | null {
  switch ((statut ?? "").toLowerCase()) {
    case "approuve":
    case "approuvee":
      return "approuve";
    case "en_attente":
      return "en_attente";
    case "rejete":
    case "rejetee":
      return "rejete";
    default:
      return null;
  }
}

const CONFIG_STATUT: Record<
  StatutCanonique,
  { libelleCourt: string; libelleBadge: string; Icon: LucideIcon; classes: string }
> = {
  approuve: {
    libelleCourt: "Vérifié",
    libelleBadge: "Compte vérifié",
    Icon: CheckCircle2,
    classes: "bg-green-50 text-green-700",
  },
  en_attente: {
    libelleCourt: "En attente",
    libelleBadge: "Vérification en cours",
    Icon: Clock3,
    classes: "bg-yellow-50 text-yellow-700",
  },
  rejete: {
    libelleCourt: "Refusé",
    libelleBadge: "Vérification refusée",
    Icon: XCircle,
    classes: "bg-red-50 text-red-700",
  },
};

interface AgentVerificationProps {
  verification?: Verification | null;
}

export default function AgentVerification({ verification }: AgentVerificationProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submitMutation = useSubmitVerification();

  const canonique = statutCanonique(verification?.statut);
  const config = canonique ? CONFIG_STATUT[canonique] : null;
  const peutSoumettre = canonique === null || canonique === "rejete";


  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setError(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const typeValide = MIME_PREFIXES_ACCEPTES.some((m) => file.type.startsWith(m));
    if (!typeValide) {
      setSelectedFile(null);
      setError("Format non accepté. Utilisez une image ou un fichier PDF.");
      return;
    }

    if (file.size > TAILLE_MAX_OCTETS) {
      setSelectedFile(null);
      setError(`Le fichier ne doit pas dépasser ${TAILLE_MAX_MO} Mo.`);
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      setError("Veuillez sélectionner votre pièce d'identité.");
      return;
    }

    setError(null);
    const formData = new FormData();
    formData.append("piece_identite", selectedFile);

    try {
      await submitMutation.mutateAsync(formData);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      console.error("Échec de l'envoi de vérification :", err); // norme 6
      setError("Une erreur est survenue lors de l'envoi. Veuillez réessayer.");
    }
  };


  return (
    <section
      aria-labelledby="verification-titre"
      className="rounded-2xl border border-border bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface">
            <FileCheck2 size={22} />
          </div>
          <div>
            <h2 id="verification-titre" className="font-semibold text-foreground">
              Vérification agent
            </h2>
            <p className="text-sm text-secondary">
              {config?.libelleCourt ?? "Non vérifié"}
            </p>
          </div>
        </div>

        {config && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium ${config.classes}`}
          >
            <config.Icon size={17} />
            {config.libelleBadge}
          </div>
        )}
      </div>

      {peutSoumettre && (
        <div className="mt-6 border-t border-border pt-6">
          <p className="mb-4 text-sm text-secondary">
            Téléversez une pièce d&apos;identité pour vérifier votre statut d&apos;agent.
          </p>

          <div className="flex flex-col gap-3 md:flex-row t">
            <label className="flex flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border p-4 hover:bg-surface focus-within:ring-2 focus-within:ring-primary/50">
              <Upload size={20} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">Choisir un fichier</p>
                <p className="truncate text-xs text-muted">
                  {selectedFile
                    ? selectedFile.name
                    : `JPG, PNG ou PDF — ${TAILLE_MAX_MO} Mo maximum`}
                </p>
              </div>
              {/* sr-only : caché visuellement, mais FOCUSABLE au clavier (norme 2) */}
              <input
                ref={inputRef}
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!selectedFile || submitMutation.isPending}
              aria-busy={submitMutation.isPending}
              className="rounded-xl bg-foreground px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitMutation.isPending ? "Envoi..." : "Envoyer"}
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-3 flex items-center gap-1.5 text-sm text-red-600">
              <AlertCircle size={15} />
              {error}
            </p>
          )}

          {verification?.commentaire_admin && (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              <strong>Commentaire :</strong> {verification.commentaire_admin}
            </div>
          )}
        </div>
      )}
    </section>
  );
}