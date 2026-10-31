import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

interface Favori {
  id: number;
  bien: {
    id: number;
    titre: string;
    prix: string;
    localisation: { ville: string; quartier: string };
    image_principale: string | null;
    type_bien: string;
    surface: number;
  };
  date_ajout: string;
}

const favorisApi = {
  list: async () => {
    const { data } = await api.get("/favoris/");
    return data;
  },
  remove: async (id: number) => {
    await api.delete(`/favoris/${id}/`);
  },
};

export function useFavoris() {
  const { isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ["favoris"],
    queryFn: favorisApi.list,
    enabled: isAuthenticated,
  });
}

export function useRemoveFavori() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: favorisApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favoris"] });
      queryClient.invalidateQueries({ queryKey: ["biens"] });
    },
  });
}

export function useIsFavori(bienId: number) {
  const { data } = useFavoris();
  const favoris = data?.results ?? data ?? [];
  const favori = favoris.find((f: any) => f.bien?.id === bienId);
  return { isFavori: !!favori, favoriId: favori?.id };
}

export function useFavorisCount() {
  const { data } = useFavoris();
  const favoris = data?.results ?? data ?? [];
  return Array.isArray(favoris) ? favoris.length : 0;
}