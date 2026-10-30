import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useRouter } from "next/navigation";
import type { User } from "@/types/user";

interface LoginCredentials {
  username: string;
  password: string;
}

interface RegisterData {
  username: string;
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  telephone?: string;
  est_agent?: boolean;
}

interface AuthResponse {
  access: string;
  user: User;
}

const authApi = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>("/auth/login/", credentials);
    return data;
  },
  register: async (data: RegisterData): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>("/auth/register/", data);
    return res.data;
  },
  profile: async (): Promise<User> => {
    const { data } = await api.get<User>("/auth/profile/");
    return data;
  },
  updateProfile: async (payload: Partial<User>): Promise<User> => {
    const { data } = await api.patch<User>("/auth/profile/", payload);
    return data;
  },
  changePassword: async (payload: { old_password: string; new_password: string }): Promise<void> => {
    await api.post("/auth/password/", payload);
  },
};

export function useLogin() {
  const { setUser, setAccessToken, setBootReady } = useAuthStore();  // ⬅️ FIX 1
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      setAccessToken(data.access);                      // ⬅️ FIX 2 (plus de setTokens)
      setUser(data.user);
      queryClient.setQueryData(["profile"], data.user);

      if (data.user.est_agent) {
        router.push("/dashboard");
      } else {
        router.push("/biens");
      }
      setBootReady(true);
    },
  });
}

export function useRegister() {
  const { setUser, setAccessToken, setBootReady } = useAuthStore();  // ⬅️ FIX 1
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      setAccessToken(data.access);                      // ⬅️ FIX 2 (plus de data.refresh)
      setUser(data.user);
      queryClient.setQueryData(["profile"], data.user);

      if (data.user.est_agent) {
        router.push("/dashboard");
      } else {
        router.push("/biens");
      }
      setBootReady(true);
    },

  });
}

export function useProfile() {
  const { isAuthenticated, bootReady } = useAuthStore();

  return useQuery({
    queryKey: ["profile"],
    queryFn: authApi.profile,
    enabled: isAuthenticated && bootReady,
    staleTime: 5 * 60 * 1000,  // ⬅️ plus Infinity : le statut (vérif, bannissement) doit finir par se rafraîchir
  });
}

export function useLogout() {
  const { logout } = useAuthStore();
  const queryClient = useQueryClient();
  return async () => {
    try {
      await api.post("/auth/logout/");  // blacklist serveur + suppression du cookie
    } catch {
      /* best effort : on déconnecte localement quoi qu'il arrive */
    }
    logout();
    queryClient.clear();
    window.location.href = "/";
  };
}



export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: (data) => {
      queryClient.setQueryData(["profile"], data);
      setUser(data); // synchro zustand → Navbar se met à jour instantanément
    },
  });
}

export function useChangePassword() {
  const logout = useLogout();
  return useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => logout(), // reconnexion imposée avec le nouveau mot de passe
  });
}