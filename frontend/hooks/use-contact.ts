import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/api";

export interface ContactPayload {
  nom: string;
  email: string;
  telephone: string;
  sujet: string;
  message: string;
}

export function useEnvoyerContact() {
  return useMutation({
    mutationFn: async (payload: ContactPayload) => {
      const { data } = await api.post("/contact/", payload);
      return data;
    },
  });
}