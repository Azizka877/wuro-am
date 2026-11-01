import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api"; 

export interface Alerte {
  id: number; type_transaction: string; type_bien: string; ville: string;
  prix_min: number | null; prix_max: number | null; surface_min: number | null;
  chambres: number | null; telephone_whatsapp: string; active: boolean; cree_le: string;
  derniere_notif: string | null;
}

export function useAlertes(options?: { enabled?: boolean }) {
  return useQuery<Alerte[]>({
    queryKey: ["alertes"],
    queryFn: async () => {
      const res = await api.get("/alertes/");
      return res.data.results ?? res.data; 
    },
    ...options,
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


export function useModifierAlerte() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<Alerte> & { id: number }) =>
      (await api.patch(`/alertes/${id}/`, payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["alertes"] }),
  });
}