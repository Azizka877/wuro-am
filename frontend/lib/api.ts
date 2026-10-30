// lib/api.ts
import axios from "axios";
import { useAuthStore } from "@/stores/auth-store";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api",
  withCredentials: true,  // ⬅️ envoie le cookie refresh_token
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken; // mémoire vive seulement
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── UN SEUL refresh même si 10 requêtes tombent en 401 simultanément
let refreshPromise: Promise<string> | null = null;

export function refreshAccessToken(): Promise<string> {
  refreshPromise ??= axios
    .post(`${api.defaults.baseURL}/auth/refresh/`, {}, { withCredentials: true })
    .then(({ data }) => {
      const access = data.access as string;
      useAuthStore.getState().setAccessToken(access);
      return access;
    })
    .finally(() => { refreshPromise = null; });
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retry) return Promise.reject(error);
    original._retry = true;
    // 401 sur /auth/login/ = mauvais identifiants, PAS une session expirée :
    // on rejecte sans tenter de refresh ni rediriger vers /?session=expiree
    if (original.url?.includes("/auth/login")) return Promise.reject(error);
    try {
      const access = await refreshAccessToken();
      original.headers.Authorization = `Bearer ${access}`;
      return api(original);          // rejoue la requête avec le nouveau token
    }      catch {
      const { isAuthenticated, logout } = useAuthStore.getState();
      logout();
      // Un visiteur anonyme qui touche une route protégée n'a pas de session
      // à perdre : on ne l'éjecte PAS avec « session expirée ».
      if (
        isAuthenticated &&
        typeof window !== "undefined" &&
        !window.location.search.includes("session=expiree")
      ) {
        window.location.href = "/?session=expiree";
      }
      return Promise.reject(error);
    }
  }
);