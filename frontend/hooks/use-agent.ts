// hooks/use-agent.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAgentProfile = (agentId: number) => {
  return useQuery({
    queryKey: ["agent", agentId],
    queryFn: async () => {
      const { data } = await api.get(`/auth/agents/${agentId}/`);
      return data;
    },
    enabled: !!agentId,
  });
};