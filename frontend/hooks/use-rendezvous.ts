import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/api";

import type {
  CreerRendezVousPayload,
  RendezVous,
} from "@/types/rendezvous";
import { useAuthStore } from "@/stores/auth-store";

function extractResults<T>(
  data: T[] | { results: T[] }
): T[] {
  if (Array.isArray(data)) {
    return data;
  }

  return data.results ?? [];
}

const rdvApi = {
  list: async (): Promise<RendezVous[]> => {
    const { data } = await api.get<
      RendezVous[] | { results: RendezVous[] }
    >("/rendez-vous/");

    return extractResults(data);
  },

  create: async (
    payload: CreerRendezVousPayload
  ): Promise<RendezVous> => {
    const { data } =
      await api.post<RendezVous>(
        "/rendez-vous/",
        payload
      );

    return data;
  },

  confirmer: async (
    id: number
  ): Promise<RendezVous> => {
    const { data } =
      await api.post<RendezVous>(
        `/rendez-vous/${id}/confirmer/`
      );

    return data;
  },

  annuler: async (
    id: number
  ): Promise<RendezVous> => {
    const { data } =
      await api.post<RendezVous>(
        `/rendez-vous/${id}/annuler/`
      );

    return data;
  },
};

const RDV_KEY = "rendez-vous";


export interface MaDemande {
  a_demande: boolean;
  statut?: string;
  rendez_vous_id?: number;
  date?: string;
  heure?: string;
}

export function useMaDemande(bienId: number) {
  const peutInterroger = useAuthStore(
    (s) => s.hydrated && s.isAuthenticated && s.isAgent && s.bootReady // ⬅️ anonyme : zéro requête (comme le dashboard)
  );
  return useQuery({
    queryKey: ["ma-demande", bienId],
    queryFn: () =>
      api.get<MaDemande>(`/rendez-vous/ma-demande/?bien=${bienId}`).then((r) => r.data),
    enabled: peutInterroger && Number.isInteger(bienId) && bienId > 0,
    staleTime: 30 * 1000,
  });
}


export function useRendezVous(options?: { enabled?: boolean }) {
  const peutLister = useAuthStore(
    (s) => s.hydrated && s.isAuthenticated && s.bootReady
  );

  return useQuery({
    queryKey: [RDV_KEY],
    queryFn: rdvApi.list,
    staleTime: 2 * 60 * 1000,
    enabled: peutLister && (options?.enabled ?? true),
  });
}



export function useCreerRendezVous() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: rdvApi.create,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [RDV_KEY],
      });
    },
  });
}

export function useConfirmerRDV() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: rdvApi.confirmer,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [RDV_KEY],
      });
    },
  });
}

export function useAnnulerRDV() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: rdvApi.annuler,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [RDV_KEY],
      });
    },
  });
}