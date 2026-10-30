// hooks/use-quartiers.ts

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Bien } from "@/types/bien";

export interface Quartier {
  id: number;
  nom: string;
  slug: string;
  ville: string;
  description: string;
  securite: number;
  ecoles: string;
  transport: string;
  prix_moyen_m2: number;
  image_url: string | null;
  biens_count: number;
}

const quartiersApi = {
  list: async () => {
    const { data } = await api.get("/quartiers/");
    // ✅ Si la réponse est paginée, extraire results
    if (data && typeof data === 'object' && 'results' in data) {
      return data.results as Quartier[];
    }
    // ✅ Si la réponse est directement un tableau
    if (Array.isArray(data)) {
      return data as Quartier[];
    }
    // ✅ Fallback : tableau vide
    return [];
  },
  detail: async (slug: string) => {
    const { data } = await api.get(`/quartiers/${slug}/`);
    return data as Quartier;
  },
  biens: async (slug: string): Promise<Bien[]> => {
    const { data } = await api.get(`/quartiers/${slug}/biens/`);
    if (data && typeof data === "object" && "results" in data) return data.results as Bien[];
    return (Array.isArray(data) ? data : []) as Bien[];
},
};

export function useQuartiers() {
  return useQuery({
    queryKey: ["quartiers"],
    queryFn: quartiersApi.list,
    // ✅ Cache plus long car les quartiers changent rarement
    staleTime: 1000 * 60 * 30, // 30 minutes
    gcTime: 1000 * 60 * 60, // 1 heure
  });
}

export function useQuartier(slug: string) {
  return useQuery({
    queryKey: ["quartier", slug],
    queryFn: () => quartiersApi.detail(slug),
    enabled: !!slug,
    retry: (failureCount, error: any) =>
      error?.response?.status === 404 ? false : failureCount < 2,
  });
}

export function useQuartierBiens(slug: string) {
  return useQuery({ 
    queryKey: ["quartier-biens", slug], 
    queryFn: () => quartiersApi.biens(slug),
    enabled: !!slug 
  });
}