import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Disponibilite {
  id: number;
  date: string;
  prix_nuit: number;
  est_reserve: boolean;
}

export interface Reservation {
  id: number;
  bien_titre: string;
  date_debut: string;
  date_fin: string;
  prix_total: number;
  statut: string;
}

// Helper : DRF renvoie soit un tableau, soit {count, results: [...]}
function extractResults<T>(data: any): T[] {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

const reservationApi = {
  disponibilites: async (bienId: number) => {
    const { data } = await api.get(`/disponibilites/?bien=${bienId}`);
    return extractResults<Disponibilite>(data);
  },
  reserver: async (payload: { bien: number; date_debut: string; date_fin: string }) => {
    const { data } = await api.post("/reservations/", payload);
    return data;
  },
  mesReservations: async () => {
    const { data } = await api.get("/reservations/");
    return extractResults<Reservation>(data);
  },
};

export function useDisponibilites(bienId: number) {
  return useQuery({
    queryKey: ["disponibilites", bienId],
    queryFn: () => reservationApi.disponibilites(bienId),
    enabled: !!bienId && bienId > 0,
  });
}

export function useReserver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reservationApi.reserver,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["disponibilites"] });
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
    },
  });
}

export function useMesReservations() {
  return useQuery({
    queryKey: ["reservations"],
    queryFn: reservationApi.mesReservations,
  });
}