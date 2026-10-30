import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

interface Message {
  id: number;
  bien: number;
  sender: number;
  sender_name: string;
  receiver: number;
  content: string;
  created_at: string;
  is_read: boolean;
}

const messagesApi = {
  list: async (bienId: number) => {
    const { data } = await api.get(`/messages/?bien=${bienId}`);
    return data as Message[];
  },
  send: async (payload: { bien: number; receiver: number; content: string }) => {
    const { data } = await api.post("/messages/", payload);
    return data;
  },
};

export function useMessages(bienId: number) {
  return useQuery({
    queryKey: ["messages", bienId],
    queryFn: () => messagesApi.list(bienId),
    enabled: !!bienId,
    refetchInterval: 5000, // Polling toutes les 5 secondes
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