"use client";

import { useEffect, useState } from "react";
import { notFound, useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, MessageCircle, Pencil, Phone } from "lucide-react";
import {
  useBienDetail,
} from "@/hooks/use-biens";

import type { BienImage } from "@/types/bien";
import { statutLabel } from "@/components/BadgeStatut";
import QuartierTouristique from "@/components/QuartierTouristique";
import { Prix } from "@/components/Prix";
import DemandeVisiteCard from "../../../components/DemandeVisiteCard";
import { useAuthStore } from "@/stores/auth-store";
import { VideoEmbed } from "@/components/VideoEmbed";
import VisiteVirtuelle from "@/components/VisiteVirtuelle";
import ChatWidget from "@/components/ChatWidget";

export default function BienDetailPage() {
  const params = useParams();
  const router = useRouter();
   const searchParams = useSearchParams();
  const id = Number(params.id);
  const user = useAuthStore((s) => s.user);

  const [currentImage, setCurrentImage] = useState(0);

  const {
    data: bien,
    isLoading,
    isError,
  } = useBienDetail(id);
 

  useEffect(() => {
  setCurrentImage(0);
}, [id]);

 if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }
  /* =========================
     Chargement
  ========================= */

  if (isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-slate-900" />

          <p className="text-slate-600">
            Chargement du bien...
          </p>
        </div>
      </main>
    );
  }

  /* =========================
     Erreur
  ========================= */

  if (isError || !bien) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Bien introuvable
          </h1>

          <p className="mt-2 text-slate-500">
            Ce bien n'existe pas ou n'est plus disponible.
          </p>

          <button
            type="button"
            onClick={() => router.back()}
            className="mt-6 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800"
          >
            Retour
          </button>
        </div>
      </main>
    );
  }

  /* =========================
     Galerie
  ========================= */

  const images: BienImage[] =
    bien.images?.length > 0
      ? bien.images
      : [
          {
            id: 0,
            image: bien.image_principale,
            is_principale: true,
            ordre: 0,
          },
        ];

  const currentImageData =
    images[currentImage];

  const nextImage = () => {
    setCurrentImage(
      (prev) => (prev + 1) % images.length
    );
  };

  const prevImage = () => {
    setCurrentImage(
      (prev) =>
        (prev - 1 + images.length) % images.length
    );
  };




  const estMonBien = user != null && bien.agent === user.id;

  const ouvrirChat = searchParams.get("chat") === "1";
  const expediteurParam = Number(searchParams.get("expediteur")) || null;
  const interlocuteurId = expediteurParam ?? bien.agent;

    const waBrut = String(bien.agent_whatsapp || bien.agent_telephone || "")
    .replace(/\D/g, "").replace(/^0+/, "");
  const waNumero = waBrut ? (waBrut.startsWith("221") ? waBrut : `221${waBrut}`) : "";
  const waLien = waNumero
    ? `https://wa.me/${waNumero}?text=${encodeURIComponent(
        `Bonjour, je suis intéressé(e) par « ${bien.titre} » vue sur Wuro Am.`
      )}`
    : null;
  const telNet = bien.agent_telephone
    ? String(bien.agent_telephone).replace(/\s/g, "")
    : null;

  return (
    <main className="min-h-screen bg-slate-50">
      {/* =========================
          CONTENU
      ========================= */}

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

        {/* Retour */}

        <button
          type="button"
          onClick={() => router.back()}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Retour
        </button>

        {/* =========================
            Galerie
        ========================= */}

        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">

          {/* Image principale */}

          <div className="relative h-[300px] overflow-hidden bg-slate-100 sm:h-[450px] lg:h-[550px]">

            {currentImageData?.image ? (
              <img
                src={currentImageData.image}
                alt={`${bien.titre} - photo ${
                  currentImage + 1
                }`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <span className="text-slate-400">
                  Aucune image disponible
                </span>
              </div>
            )}

            {/* Navigation */}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  aria-label="Image précédente"
                  className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-2xl text-white backdrop-blur-sm transition hover:bg-black/70"
                >
                  ←
                </button>

                <button
                  type="button"
                  onClick={nextImage}
                  aria-label="Image suivante"
                  className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-2xl text-white backdrop-blur-sm transition hover:bg-black/70"
                >
                  →
                </button>

                {/* Compteur */}

                <div className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1.5 text-sm text-white backdrop-blur-sm">
                  {currentImage + 1} / {images.length}
                </div>
              </>
            )}
          </div>

          {/* =========================
              Miniatures
          ========================= */}

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3 p-4 sm:grid-cols-6 lg:grid-cols-8">
              {images.map((img, index) => (
                <button
                  type="button"
                  key={img.id}
                  onClick={() =>
                    setCurrentImage(index)
                  }
                  aria-label={`Afficher la photo ${
                    index + 1
                  }`}
                  className={`relative aspect-video overflow-hidden rounded-xl border-2 transition ${
                    currentImage === index
                      ? "border-slate-900"
                      : "border-transparent hover:border-slate-300"
                  }`}
                >
                  {img.image ? (
                    <img
                      src={img.image}
                      alt={`${bien.titre} - miniature ${
                        index + 1
                      }`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full bg-slate-100" />
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* =========================
            Informations
        ========================= */}

        <div className="mt-8 grid gap-8 lg:grid-cols-3">

          {/* Colonne principale */}

          <div className="space-y-8 lg:col-span-2">

            {/* Titre */}

            <section className="rounded-2xl bg-white p-6 shadow-sm">

              <div className="flex flex-wrap items-start justify-between gap-4">

                <div>
                                    <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-wide text-slate-600">
                      {bien.type_bien}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      bien.type_transaction === "location"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}>
                      {bien.type_transaction === "location" ? "À louer" : "À vendre"}
                    </span>
                  </div>

                  <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {bien.titre}
                  </h1>

                  <p className="mt-2 text-slate-500">
                    {bien.localisation?.quartier},{" "}
                    {bien.localisation?.ville}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    {bien.type_transaction === "location" ? "Loyer mensuel" : "Prix"}
                  </p>
                  <Prix montant={bien.prix} className="text-2xl font-bold text-slate-900" />
                  {bien.prix_nuit && (
                    <p className="mt-1 text-sm text-slate-500">
                      {bien.prix_nuit.toLocaleString(
                        "fr-FR"
                      )}{" "}
                      FCFA / nuit
                    </p>
                  )}
                </div>
              </div>

              {/* Caractéristiques */}

              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-4">

                <div>
                  <p className="text-sm text-slate-500">
                    Surface
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {bien.surface} m²
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Chambres
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {bien.chambres}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Salles de bain
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {bien.salles_de_bain}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Statut
                  </p>
                  <p className="mt-1 font-semibold capitalize text-slate-900">
                    {statutLabel(bien.status)}
                  </p>
                </div>
              </div>
            </section>

            {/* Description */}

            {bien.description && (
              <section className="rounded-2xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-slate-900">
                  Description
                </h2>

                <p className="mt-4 whitespace-pre-line leading-7 text-slate-600">
                  {bien.description}
                </p>
              </section>
            )}

            {/* Vidéo */}

              {bien.video_url && (
                <section className="rounded-2xl bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-slate-900">
                    Visite vidéo
                  </h2>
                  <div className="mt-4">
                  <VideoEmbed url={bien.video_url} titre={bien.titre} />
                  </div>
                </section>
              )}

              {/* Visite virtuelle */}

              {bien.url_visite_virtuelle && (
                <section className="rounded-2xl bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-slate-900">
                    Visite virtuelle 3D
                  </h2>
                  <div className="mt-4">
                    <VisiteVirtuelle url={bien.url_visite_virtuelle} titre={bien.titre} />
                  </div>
                </section>
              )}

            {/* Équipements */}

            {bien.equipements &&
              bien.equipements.length > 0 && (
                <section className="rounded-2xl bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-slate-900">
                    Équipements
                  </h2>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {bien.equipements.map(
                      (equipement) => (
                        <span
                          key={equipement}
                          className="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-700"
                        >
                          {equipement}
                        </span>
                      )
                    )}
                  </div>
                </section>
              )}

            {/* Année */}

            {bien.construit_en && (
              <section className="rounded-2xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-slate-900">
                  Informations
                </h2>

                <div className="mt-4">
                  <p className="text-sm text-slate-500">
                    Année de construction
                  </p>

                  <p className="mt-1 font-semibold text-slate-900">
                    {bien.construit_en}
                  </p>
                </div>
              </section>
            )}

            {/* Quartier */}

            {bien.localisation?.quartier && (
              <QuartierTouristique
                nomQuartier={bien.localisation.quartier}
                ville={bien.localisation.ville}
                quartierData={bien.localisation.quartier_details}
              />
            )}
          </div>

          {/* =========================
              Réservation
          ========================= */}
        <aside className="lg:col-span-1 space-y-6">
           {estMonBien && (
              <Link
                href={`/biens/${bien.id}/modifier`}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                <Pencil size={16} /> Modifier ce bien
              </Link>
            )}
          {/* Bloc agent */}
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Publié par</h2>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                {(bien.agent_nom || "A").trim().charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-slate-900">
                  {bien.agent_nom || "Agence Wuro Am"}
                </p>
                {bien.agent_verification === "verifie" && (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-green-700">
                    <CheckCircle2 size={13} /> Agent vérifié
                  </span>
                )}
              </div>
            </div>

            {(waLien || telNet) && (
              <div className="mt-5 grid gap-2">
                {waLien && (
                  <a
                    href={waLien}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-white transition hover:brightness-95"
                  >
                    <MessageCircle size={17} /> Discuter sur WhatsApp
                  </a>
                )}
                {telNet && (
                  <a
                    href={`tel:${telNet}`}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Phone size={16} /> {bien.agent_telephone}
                  </a>
                )}
              </div>
            )}

            <p className="mt-4 text-xs leading-5 text-slate-400">
              Ne payez jamais d&apos;acompte en dehors de la plateforme — votre acompte de visite est sécurisé via Wuro Am.
            </p>
          </section>

          <DemandeVisiteCard
            bienId={bien.id}
            titreBien={bien.titre}
            cibleDesactivee={bien.status === "vendu" || bien.status === "loue"}
            estMonBien={estMonBien}
          />
        </aside>
        </div>
      </div>
      {/* Chat contextuel avec l'agent */}
{user && interlocuteurId != null && interlocuteurId !== user.id && (ouvrirChat || !estMonBien) && (
  <ChatWidget
    key={`${bien.id}-${interlocuteurId}`}
    bienId={bien.id}
    agentId={interlocuteurId}
    agentName={estMonBien ? "" : bien.agent_nom || "Agence Wuro Am"}
    defaultOpen={ouvrirChat}
  />
)}
    </main>
  );
}