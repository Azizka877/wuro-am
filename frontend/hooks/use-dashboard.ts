import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";

import { api } from "@/lib/api";
import type { Bien, BienStatus } from "@/types/bien";

export interface AgentStats {
  total_biens: number;
  biens_disponibles: number;
  biens_vendus: number;
  messages_count: number;
  favoris_count: number;
  commission_estimee: number;
  revenus_total: number;
}

type MesBiensResponse =
  | Bien[]
  | {
      results: Bien[];
    };

const dashboardApi = {
  stats: async (): Promise<AgentStats> => {
    const { data } = await api.get<AgentStats>("/biens/stats/");

    return data;
  },

  mesBiens: async (): Promise<Bien[]> => {
    const { data } = await api.get<MesBiensResponse>(
      "/biens/mes-biens/"
    );

    if (Array.isArray(data)) {
      return data;
    }

    return data.results ?? [];
  },

  changerStatus: async ({
    id,
    status,
  }: {
    id: number;
    status: BienStatus;
  }): Promise<Bien> => {
    const { data } = await api.patch<Bien>(
      `/biens/${id}/changer_status/`,
      {
        status,
      }
    );

    return data;
  },
};

// Ne tire sur le réseau que si agent authentifié ET session restaurée
function useAgentGate(): boolean {
  return useAuthStore(
    (s) => s.hydrated && s.isAuthenticated && s.isAgent && s.bootReady
  );
}

export function useAgentStats() {
  const enabled = useAgentGate();
  return useQuery({
    queryKey: ["agent-stats"],
    queryFn: dashboardApi.stats,
    enabled,
    staleTime: 60 * 1000, 
  });
}

export function useMesBiens() {
  const enabled = useAgentGate();
  return useQuery({
    queryKey: ["mes-biens"],
    queryFn: dashboardApi.mesBiens,
    enabled,
    staleTime: 60 * 1000,
  });
}




export function useChangerStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: dashboardApi.changerStatus,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["mes-biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["agent-stats"],
      });

      queryClient.invalidateQueries({
        queryKey: ["biens"],
      });
    },
  });
}