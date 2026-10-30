// helpers (lib/api-errors.ts)
import axios from "axios";

export function extractApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const d = err.response?.data;
    if (typeof d === "string") return d;
    if (d?.detail) return String(d.detail);
    const first = d ? Object.values(d)[0] : null;   // format DRF : { champ: [msgs] }
    if (Array.isArray(first)) return String(first[0]);
  }
  return "Une erreur est survenue. Réessayez.";
}