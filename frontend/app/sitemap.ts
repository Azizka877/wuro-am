import { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wuro-am.com";
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export const revalidate = 86400; // régénéré chaque jour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statiques: MetadataRoute.Sitemap = ["", "/quartiers", "/confidentialite", "/conditions"].map((p) => ({
    url: `${SITE}${p}`,
    lastModified: new Date(),
  }));

  try {
    const res = await fetch(`${API}/api/quartiers/`, { next: { revalidate: 86400 } });
    if (!res.ok) return statiques;
    const data = await res.json();
    const liste: { slug: string }[] = Array.isArray(data) ? data : (data.results ?? []);
    return [
      ...statiques,
      ...liste.map((q) => ({ url: `${SITE}/quartiers/${q.slug}`, lastModified: new Date() })),
    ];
  } catch {
    return statiques; // API en panne : on livre au moins les pages statiques
  }
}
