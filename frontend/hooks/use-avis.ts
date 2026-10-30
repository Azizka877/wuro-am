import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Avis {
  id: number;
  auteur_nom: string;
  auteur_initiales: string;
  note: number;
  commentaire: string;
  date_formattee: string;
}

export interface CreerAvisPayload {
  bien: number;
  note: number;
  commentaire: string;
}

const avisApi = {
  list: async (bienId: number) => {
    const { data } = await api.get("/avis/", { params: { bien: bienId } });
    return data as Avis[];
  },
  create: async (payload: CreerAvisPayload) => {
    const { data } = await api.post("/avis/", payload);
    return data;
  },
  moyenne: async (bienId: number) => {
    const { data } = await api.get(`/avis/?bien=${bienId}`);
    const avis = data as Avis[];
    if (avis.length === 0) return { moyenne: 0, total: 0 };
    const moyenne = avis.reduce((acc, a) => acc + a.note, 0) / avis.length;
    return { moyenne: Math.round(moyenne * 10) / 10, total: avis.length };
  },
};

const AVIS_KEY = "avis";

export function useAvis(bienId: number) {
  return useQuery({
    queryKey: [AVIS_KEY, bienId],
    queryFn: () => avisApi.list(bienId),
    enabled: !!bienId,
    staleTime: 1000 * 60 * 5,
  });
}

export function useMoyenneAvis(bienId: number) {
  return useQuery({
    queryKey: [AVIS_KEY, "moyenne", bienId],
    queryFn: () => avisApi.moyenne(bienId),
    enabled: !!bienId,
    staleTime: 1000 * 60 * 5,
  });
}

export function useCreerAvis() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: avisApi.create,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [AVIS_KEY, variables.bien] });
      queryClient.invalidateQueries({ queryKey: [AVIS_KEY, "moyenne", variables.bien] });
    },
  });
}