import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/api";
import { useUIStore } from "@/stores/ui-store";
import type {
  Bien,
  BienDetail,
} from "@/types/bien";

export interface CreerBienPayload {
  type_transaction: string;
  titre: string;
  description: string;
  type_bien: string;
  prix: number;
  surface: number;
  chambres: number;
  salles_de_bain: number;
  localisation: number;
  status?: string;

  image_principale?: File | null;

  images: File[];

  url_visite_virtuelle: string | null;
  video_url: string | null;
}

export interface BiensFilters {
  ids?: string;
  type_transaction?: string;
  type_bien?: string;
  ville?: string;

  prix_min?: number;
  prix_max?: number;

  surface_min?: number;
  surface_max?: number;

  chambres?: number;

  search?: string;

  ordering?: string;

  page?: number;
  page_size?: number;
}

export interface BiensResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Bien[];
}
export interface ModifierBienPayload {
  titre: string;
  description: string;
  type_transaction: string;
  type_bien: string;
  prix: number;
  surface: number;
  chambres: number;
  salles_de_bain: number;
  localisation: number;
  status: string;
  image_principale?: File | null;
  images_supplementaires?: File[];
  url_visite_virtuelle?: string | null;
  video_url?: string | null;
}

const biensApi = {
  list: async (
    filters?: BiensFilters
  ): Promise<BiensResponse> => {
    const { data } = await api.get<BiensResponse>(
      "/biens/",
      {
        params: filters,
      }
    );

    return data;
  },

  featured: async (): Promise<Bien[]> => {
    const { data } = await api.get<Bien[]>(
      "/biens/featured/"
    );

    return data;
  },
  update: async (
  id: number,
  formData: FormData
) => {
  const { data } = await api.patch(
    `/biens/${id}/`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return data;
},

  detail: async (
    id: number
  ): Promise<BienDetail> => {
    const { data } = await api.get<BienDetail>(
      `/biens/${id}/`
    );

    return data;
  },

 toggleFavori: async (id: number) => {
  const { data } = await api.post(
    `/biens/${id}/favori/`
  );

  return data;
},
  supprimer: async (id: number): Promise<void> => {
  await api.post(`/biens/${id}/supprimer/`);
},

  creer: async (
    payload: CreerBienPayload
  ): Promise<BienDetail> => {
    const formData = new FormData();

    formData.append("titre", payload.titre);
    formData.append(
      "description",
      payload.description
    );
    formData.append("titre", payload.titre);
    formData.append(
      "description",
      payload.description
    );
    formData.append(
      "type_transaction",
      payload.type_transaction
    );
    formData.append(
      "type_bien",
      payload.type_bien
    );
    formData.append(
      "prix",
      String(payload.prix)
    );
    formData.append(
      "surface",
      String(payload.surface)
    );
    formData.append(
      "chambres",
      String(payload.chambres)
    );
    formData.append(
      "salles_de_bain",
      String(payload.salles_de_bain)
    );
    formData.append(
      "localisation",
      String(payload.localisation)
    );

    if (payload.status) {
      formData.append(
        "status",
        payload.status
      );
    }

    if (payload.image_principale) {
      formData.append(
        "image_principale",
        payload.image_principale
      );
    }

    for (const image of payload.images) {
      formData.append(
        "images_supplementaires",
        image
      );
    }

    if (payload.url_visite_virtuelle) {
      formData.append(
        "url_visite_virtuelle",
        payload.url_visite_virtuelle
      );
    }

    if (payload.video_url) {
      formData.append(
        "video_url",
        payload.video_url
      );
    }

    const { data } = await api.post<BienDetail>(
      "/biens/",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return data;
  },
};

export function useBiens(
  filters?: BiensFilters,
   options?: {
    enabled?: boolean;
    keepPreviousData?: boolean;
    refetchInterval?: number | false;
  }
) {
  return useQuery({
    queryKey: ["biens", filters],
    queryFn: () => biensApi.list(filters),
    enabled: options?.enabled ?? true,
    placeholderData: options?.keepPreviousData
      ? (prev: BiensResponse | undefined) => prev
      : undefined,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

export function useFeaturedBiens() {
  return useQuery({
    queryKey: ["featured-biens"],
    queryFn: biensApi.featured,

    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
}

export function useBienDetail(id: number) {
  return useQuery({
    queryKey: ["biens", id],          
    queryFn: () => biensApi.detail(id),
    enabled: Number.isInteger(id) && id > 0,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });
}

export function useToggleFavori() {
  const queryClient = useQueryClient();

  const setLoginModalOpen = useUIStore(
    (state) => state.setLoginModalOpen
  );

  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await biensApi.toggleFavori(id);
      return data;
    },

    onMutate: async (id) => {
      await queryClient.cancelQueries({
        queryKey: ["biens"],
      });

      const previousData = queryClient.getQueryData(["biens"]);

      queryClient.setQueriesData(
        { queryKey: ["biens"] },
        (old: any) => {
          if (!old) return old;

          if (Array.isArray(old)) {
            return old.map((bien) =>
              bien.id === id
                ? {
                    ...bien,
                    est_favori: !bien.est_favori,
                  }
                : bien
            );
          }

          if (Array.isArray(old.results)) {
            return {
              ...old,
              results: old.results.map((bien: any) =>
                bien.id === id
                  ? {
                      ...bien,
                      est_favori: !bien.est_favori,
                    }
                  : bien
              ),
            };
          }

          return old;
        }
      );

      return { previousData };
    },

    onError: (error: any, _id, context) => {
      if (error?.response?.status === 401) {
        setLoginModalOpen(true);
        return;
      }

      if (context?.previousData) {
        queryClient.setQueryData(
          ["biens"],
          context.previousData
        );
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["featured-biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["favoris"],
      });
    },
  });
}


export function useCreerBien() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: biensApi.creer,
    
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["mes-biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["agent-stats"],
      });
    },
  });
}

export function useSupprimerBien() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: biensApi.supprimer,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["mes-biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["agent-stats"],
      });
    },
  });
}

export function useBiensPagination(
  filters: BiensFilters = {}
) {
  const page = filters.page ?? 1;
  const pageSize = filters.page_size ?? 12;

  const query = useQuery({
    queryKey: [
      "biens",
      "paginated",
      {
        ...filters,
        page,
        page_size: pageSize,
      },
    ],

    queryFn: () =>
      biensApi.list({
        ...filters,
        page,
        page_size: pageSize,
      }),

    placeholderData: (
      previousData
    ) => previousData,
  });

  const totalPages = query.data
    ? Math.ceil(
        query.data.count / pageSize
      )
    : 0;

  return {
    ...query,

    page,
    pageSize,
    totalPages,

    hasNext:
      !!query.data?.next,

    hasPrevious:
      !!query.data?.previous,
  };
}

export async function prefetchNextPage(
  queryClient: ReturnType<
    typeof useQueryClient
  >,
  filters: BiensFilters,
  currentPage: number
) {
  const pageSize =
    filters.page_size ?? 12;

  await queryClient.prefetchQuery({
    queryKey: [
      "biens",
      "paginated",
      {
        ...filters,
        page: currentPage + 1,
        page_size: pageSize,
      },
    ],

    queryFn: () =>
      biensApi.list({
        ...filters,
        page: currentPage + 1,
        page_size: pageSize,
      }),
  });
}

export function useModifierBien() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: ModifierBienPayload;
    }) => {
      const formData = new FormData();

      formData.append("titre", payload.titre);
      formData.append("description", payload.description);
      formData.append("type_bien", payload.type_bien);
      formData.append("prix", String(payload.prix));
      formData.append("surface", String(payload.surface));
      formData.append(
        "chambres",
        String(payload.chambres)
      );
      formData.append(
        "salles_de_bain",
        String(payload.salles_de_bain)
      );
      formData.append(
        "localisation",
        String(payload.localisation)
      );
      formData.append("status", payload.status);
      if (payload.type_transaction) {
        formData.append("type_transaction", payload.type_transaction);
      }

       if (payload.url_visite_virtuelle !== undefined) {
        formData.append(
          "url_visite_virtuelle",
          payload.url_visite_virtuelle ?? ""
        );
      }

      if (payload.video_url !== undefined) {
        formData.append(
          "video_url",
          payload.video_url ?? ""
        );
      }

      if (payload.image_principale) {
        formData.append(
          "image_principale",
          payload.image_principale
        );
      }

      payload.images_supplementaires?.forEach(
        (image) => {
          formData.append(
            "images_supplementaires",
            image
          );
        }
      );

      return biensApi.update(id, formData);
    },

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["mes-biens"],
      });

      queryClient.invalidateQueries({
        queryKey: ["agent-stats"],
      });

      queryClient.invalidateQueries({
        queryKey: ["biens", variables.id],
      });
    },
  });
}