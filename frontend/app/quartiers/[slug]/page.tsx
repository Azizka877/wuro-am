import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QuartierDetail from "./QuartierDetail";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wuro-am.sn";

async function getQuartier(slug: string) {
  try {
    const res = await fetch(`${API}/api/quartiers/${slug}/`, {
      next: { revalidate: 3600 }, // cache serveur 1 h
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null; // API en panne → 404 propre, jamais de crash
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const q = await getQuartier(slug);
  if (!q) return { title: "Quartier introuvable | Wuro Am" };

  const titre = `${q.nom}, ${q.ville} — prix, sécurité, logement | Wuro Am`;
  const description = `${q.nom} (${q.ville}, Sénégal) : prix moyen de ${Number(q.prix_moyen_m2 ?? 0).toLocaleString("fr-FR")} FCFA/m², sécurité ${q.securite}/5, ${q.biens_count} bien(s) disponible(s). Écoles, transports et repères pour choisir sereinement.`;

  return {
    metadataBase: new URL(SITE),
    title: titre,
    description,
    alternates: { canonical: `/quartiers/${slug}` },
    openGraph: {
      title: titre,
      description,
      url: `/quartiers/${slug}`,
      images: q.image_url ? [{ url: q.image_url }] : undefined,
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const q = await getQuartier(slug);
  if (!q) notFound();

  const prix = Number(q.prix_moyen_m2 ?? 0).toLocaleString("fr-FR");

  // FAQ unique source de vérité : rendue côté client + balisée FAQPage côté serveur
  const faq = [
    {
      question: `Quel est le prix au m² à ${q.nom} ?`,
      answer: `Le prix moyen observé à ${q.nom} est d'environ ${prix} FCFA par m². Il s'agit d'une estimation indicative : le prix réel d'un bien dépend de son type (appartement, villa, terrain), de son état et de son emplacement exact dans le quartier.`,
    },
    {
      question: `${q.nom} est-il un quartier sûr ?`,
      answer:
        q.securite >= 4
          ? `${q.nom} est réputé comme un quartier sûr de ${q.ville}, agréable de jour comme de nuit. Comme partout, les réflexes habituels de vigilance restent de mise.`
          : q.securite >= 3
            ? `${q.nom} présente un niveau de sécurité correct et est considéré comme tranquille aux heures habituelles. Une vigilance normale est recommandée, comme dans la plupart des quartiers urbains.`
            : `Le niveau de sécurité à ${q.nom} est plus mitigé. Nous recommandons de visiter les biens en journée et, idéalement, accompagné d'un conseiller qui connaît bien le quartier.`,
    },
    {
      question: `Où se situe ${q.nom} ?`,
      answer:
        `${q.nom} se trouve à ${q.ville}, au Sénégal.` +
        (q.distance_mer_km != null ? ` Le front de mer est à environ ${Number(q.distance_mer_km).toLocaleString("fr-FR")} km.` : "") +
        (q.distance_aeroport_km != null ? ` L'aéroport international Blaise-Diagne (AIBD) est à environ ${Number(q.distance_aeroport_km).toLocaleString("fr-FR")} km.` : ""),
    },
    {
      question: `Comment trouver un logement à ${q.nom} ?`,
      answer: `Wuro Am référence actuellement ${q.biens_count} bien(s) à ${q.nom}. Parcourez les annonces vérifiées sur cette page ou utilisez notre moteur de recherche pour comparer avec les quartiers voisins.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: SITE },
          { "@type": "ListItem", position: 2, name: "Guide des quartiers", item: `${SITE}/quartiers` },
          { "@type": "ListItem", position: 3, name: q.nom },
        ],
      },
      {
        "@type": "Place",
        name: `${q.nom}, ${q.ville}`,
        description: q.description ?? undefined,
        image: q.image_url ?? undefined,
        containedInPlace: {
          "@type": "City",
          name: q.ville,
          address: { "@type": "PostalAddress", addressCountry: "SN" },
        },
        geo:
          q.latitude != null && q.longitude != null
            ? { "@type": "GeoCoordinates", latitude: Number(q.latitude), longitude: Number(q.longitude) }
            : undefined,
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };

  return (
    <>
      {/* V-15 (audit 2026-12) : échappement de « < » — une chaîne contenant « </script> »
          dans un champ alimenté par la base aurait fermé la balise et permis une
          injection HTML (XSS différé). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <QuartierDetail slug={slug} quartier={q} faq={faq} />
    </>
  );
}