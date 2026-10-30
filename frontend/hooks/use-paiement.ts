import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

interface InitierPaiementPayload {
bien_id: number;
  date: string;       
  heure: string;      
  notes?: string;
  telephone?: string;
}

const paiementsApi = {
  initier: async (payload: InitierPaiementPayload) => {
    const { data } = await api.post("/paiements/initier/", payload);
    return data as { paiement: any; invoice_url: string };
  },
  list: async () => {
    const { data } = await api.get("/paiements/");
    return data as any[];
  },
};

export function useInitierPaiement() {
  return useMutation({
    mutationFn: paiementsApi.initier,
  });
}

export function usePaiements() {
  return useQuery({
    queryKey: ["paiements"],
    queryFn: paiementsApi.list,
  });
}


export interface StatutPaiement {
  status: "en_attente" | "paye" | "echoue" | "rembourse";
  bien_id: number;
}

export function useStatutPaiement(ref: string | null) {
  return useQuery({
    queryKey: ["paiement-statut", ref],
    queryFn: async () => {
      const { data } = await api.get<StatutPaiement>(`/paiements/statut/${ref}/`);
      return data;
    },
    enabled: !!ref,
    retry: 2,
    // Tant que "en_attente", re-demande toutes les 3 s ; s'arrête dès que c'est tranché
    refetchInterval: (q) => (q.state.data?.status === "en_attente" ? 3000 : false),
  });
}