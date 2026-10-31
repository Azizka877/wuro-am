import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api"; // ⚠️ même client que use-biens.ts

export interface Alerte {
  id: number; type_transaction: string; type_bien: string; ville: string;
  prix_min: number | null; prix_max: number | null; surface_min: number | null;
  chambres: number | null; telephone_whatsapp: string; active: boolean; cree_le: string;
}

export function useAlertes() {
  return useQuery<Alerte[]>({
    queryKey: ["alertes"],
    queryFn: async () => {
      const res = await api.get("/alertes/");
      return res.data.results ?? res.data; // tolère pagination ou tableau nu (leçon mes-biens 😉)
    },
  });
}

export function useCreerAlerte() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<Alerte>) => (await api.post("/alertes/", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["alertes"] }),
  });
}

export function useSupprimerAlerte() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/alertes/${id}/`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["alertes"] }),
  });
}