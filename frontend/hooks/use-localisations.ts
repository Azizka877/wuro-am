import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

interface Localisation {
  id: number;
  ville: string;
  quartier: string;
  region: string;
}

const localisationsApi = {
  list: async () => {
    const { data } = await api.get("/localisations/");
    return data as Localisation[];
  },
  search: async (query: string) => {
    if (query.length < 2) return [];
    const { data } = await api.get<Localisation[]>(
      `/localisations/search/?search=${encodeURIComponent(query)}`
    );
    return data;
  },
};

export function useLocalisations() {
  return useQuery({
    queryKey: ["localisations"],
    queryFn: localisationsApi.list,
    staleTime: 1000 * 60 * 30,
  });
}

export function useLocalisationSearch(query: string) {
  return useQuery({
    queryKey: ["localisations-search", query],
    queryFn: () => localisationsApi.search(query),
    enabled: query.length >= 2,
    staleTime: 1000 * 60 * 5, // 5 min suffisent pour l'autocomplete
  });
}