import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Notification {
  id: number;
  type_notification: string;
  titre: string;
  corps: string;
  url: string;
  lu: boolean;
  cree_le: string;
}

export function useNotifications(options?: { enabled?: boolean }) {
  return useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await api.get("/notifications/");
      return res.data.results ?? res.data;
    },
    refetchInterval: 60_000, // badge à jour toutes les minutes
    ...options,
  });
}

export function useMarquerLue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.patch(`/notifications/${id}/`, { lu: true })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

export function useToutMarquerLu() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.post("/notifications/tout_marquer_lu/")).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}