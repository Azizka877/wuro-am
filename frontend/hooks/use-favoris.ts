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
    type_transaction: string;
    surface: number;
    chambres: number;
    salles_de_bain: number;
    status: string;
  };
  date_ajout: string;
}

// Le backend pagine la liste (PageNumberPagination) : la réponse est soit
// un tableau brut, soit { count, next, previous, results }. On normalise
// dans le queryFn, comme use-notifications.ts.
const favorisApi = {
  list: async (): Promise<Favori[]> => {
    const { data } = await api.get<Favori[] | { results: Favori[] }>("/favoris/");
    return Array.isArray(data) ? data : (data.results ?? []);
  },
  remove: async (id: number) => {
    await api.delete(`/favoris/${id}/`);
  },
};

export function useFavoris() {
  const { isAuthenticated, hydrated, bootReady } = useAuthStore();

  return useQuery({
    queryKey: ["favoris"],
    queryFn: favorisApi.list,
    // Ne pas requêter sur un isAuthenticated « optimiste » (user réhydraté
    // du localStorage mais access token absent, en mémoire vive seulement) :
    // on attend que SessionBootstrap ait restauré la session, sinon la
    // requête part sans token et l'API répond 401 au boot.
    enabled: isAuthenticated && hydrated && bootReady,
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
  const favori = (data ?? []).find((f) => f.bien?.id === bienId);
  return { isFavori: !!favori, favoriId: favori?.id };
}

export function useFavorisCount() {
  const { data } = useFavoris();
  return data?.length ?? 0;
}
