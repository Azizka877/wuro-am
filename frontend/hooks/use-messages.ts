import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Message {
  id: number;
  bien: number;
  sender: number;
  sender_name: string;
  receiver: number;
  content: string;
  audio?: string | null;
  duree?: number | null;
  created_at: string;
  is_read: boolean;
}

const messagesApi = {
  list: async (bienId: number) => {
    const { data } = await api.get(`/messages/?bien=${bienId}`);
    return (data.results ?? data) as Message[];
  },
  send: async (payload: { bien: number; receiver: number; content: string }) => {
    const { data } = await api.post("/messages/", payload);
    return data;
  },
};

export function useMessages(bienId: number, avecId?: number) {
  return useQuery<Message[]>({
    queryKey: ["messages", bienId, avecId ?? null],
    queryFn: async () => {
      const params = new URLSearchParams({ bien: String(bienId) });
      if (avecId) params.set("avec", String(avecId));
      const res = await api.get(`/messages/?${params.toString()}`);
      return res.data.results ?? res.data;
    },
    refetchInterval: 10_000, // ⚠️ garde ta valeur actuelle si différente
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: messagesApi.send,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["messages", variables.bien] });
    },
  });
}




export function useModifierMessage(bienId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, content }: { id: number; content: string }) => {
      const { data } = await api.patch(`/messages/${id}/`, { content });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["messages", bienId] }),
  });
}

export function useSupprimerMessage(bienId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/messages/${id}/`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["messages", bienId] }),
  });
}