export type RendezVousStatut =
  | "en_attente"
  | "confirme"
  | "annule"
  | "termine";

export interface RendezVous {
  id: number;

  bien: number;
  bien_titre: string;
  bien_image: string | null;

  client: number;
  client_nom: string;

  agent: number;
  agent_nom: string;

  date: string;
  heure: string;

  notes: string;

  statut: RendezVousStatut;

  cree_le: string;
}

export interface CreerRendezVousPayload {
  bien: number;
  date: string;
  heure: string;
  notes?: string;
}