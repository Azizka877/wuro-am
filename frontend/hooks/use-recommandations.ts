import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Bien } from "./use-biens";

const RECOMMANDATIONS_KEY = "recommandations";

export function useRecommandations() {
  return useQuery({
    queryKey: [RECOMMANDATIONS_KEY],
    queryFn: async () => {
      const { data } = await api.get("/biens/recommandations/");
      return data as Bien[];
    },
    staleTime: 1000 * 60 * 10, // 10 min
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });
}