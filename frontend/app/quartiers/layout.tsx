import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Guide des quartiers du Sénégal — prix, sécurité, écoles | Wuro Am",
  description:
    "Découvrez les quartiers du Sénégal : prix au m², sécurité, écoles et transports à Dakar, Thiès, Saly, Saint-Louis et partout au pays. Tout pour bien choisir avant d'acheter ou louer.",
  alternates: { canonical: "/quartiers" },
  openGraph: {
    title: "Guide des quartiers du Sénégal | Wuro Am",
    description:
      "Prix au m², sécurité, écoles et transports : tout pour choisir son quartier avant d'acheter ou louer.",
  },
};

export default function QuartiersLayout({ children }: { children: React.ReactNode }) {
  return children;
}