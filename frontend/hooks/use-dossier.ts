import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface DocumentDossier {
  id: number;
  type: string;
  type_display: string;
  nom: string;
  url: string;
  televerse_le: string;
}

export interface Dossier {
  id: number;
  profession: string;
  employeur: string;
  revenu_mensuel: number | null;
  statut: string;
  documents: DocumentDossier[];
  types_presents: string[];
  documents_manquants: string[];
  complet: boolean;
}

export function useMonDossier() {
  return useQuery<Dossier>({
    queryKey: ["dossier"],
    queryFn: async () => (await api.get("/dossiers/mon_dossier/")).data,
  });
}

export function useMajDossier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<Pick<Dossier, "profession" | "employeur" | "revenu_mensuel">>) =>
      (await api.patch("/dossiers/mon_dossier/", payload)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dossier"] }),
  });
}

export function useAjouterDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ type, fichier }: { type: string; fichier: File }) => {
      const formData = new FormData();
      formData.append("type", type);
      formData.append("fichier", fichier);
      return (await api.post("/dossiers/ajouter_document/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })).data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dossier"] }),
  });
}

export function useSupprimerDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/dossiers/documents/${id}/`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dossier"] }),
  });
}