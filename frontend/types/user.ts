export type VerificationStatut =
  | "en_attente"
  | "approuve"
  | "approuvee"
  | "rejete"
  | "rejetee"
  | string;

export interface Verification {
  statut: VerificationStatut;
  date_soumission?: string | null;
  date_verification?: string | null;
  commentaire_admin?: string | null;
}

export interface User {
  id: number;

  username: string;
  email: string;

  first_name: string;
  last_name: string;

  telephone?: string | null;
  whatsapp?: string | null;

  avatar?: string | null;

  est_agent: boolean;
  est_verifie?: boolean;

  bio?: string | null;
  ville?: string | null;

  verification: Verification | null;
}