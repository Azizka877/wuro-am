import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Bien } from "@/types/bien";

const RECOMMANDATIONS_KEY = "recommandations";

export function useRecommandations(enabled: boolean = true) {
  return useQuery({
    queryKey: [RECOMMANDATIONS_KEY],
    queryFn: async () => {
      const { data } = await api.get("/biens/recommandations/");
      return data as Bien[];
    },
    enabled,                      
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });
}