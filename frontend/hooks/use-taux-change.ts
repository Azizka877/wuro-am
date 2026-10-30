// hooks/use-taux-change.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface TauxChange {
  XOF: number;
  EUR: number;
  USD: number;
  GBP: number;
}

export function useTauxChange() {
  return useQuery({
    queryKey: ["taux-change"],
    queryFn: async () => {
      const { data } = await api.get("/biens/taux-change/");
      return data as TauxChange;
    },
    staleTime: 1000 * 60 * 60 * 6, // 6h — inutile de refetch souvent
  });
}