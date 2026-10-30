import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import type {
  Verification,
} from "@/types/user";

const verificationApi = {
  submit: async (
    formData: FormData
  ) => {
    const { data } = await api.post(
      "/auth/verifier/",
      formData,
      {
        headers: {
          "Content-Type":
            "multipart/form-data",
        },
      }
    );

    return data;
  },

  status: async (): Promise<
    Verification | null
  > => {
    const { data } =
      await api.get<{
        verification:
          | Verification
          | null;
      }>("/auth/profile/");

    return data.verification ?? null;
  },
};


export function useSubmitVerification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: verificationApi.submit,

    onSuccess: async () => {
      // Resynchroniser le user du store (le badge lit user.verification)
      try {
        const { data: profil } = await api.get("/auth/profile/");
        useAuthStore.getState().setUser(profil.user ?? profil);
      } catch {
        // non bloquant : le badge se mettra à jour au prochain passage
      }
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

