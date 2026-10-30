export type BienType =
  | "maison"
  | "appartement"
  | "villa"
  | "terrain"
  | "bureau"
  | "commerce"
  | "immeuble"
  | "autre";

export type BienStatus =
  | "disponible"
  | "en_negociation"
  | "vendu"
  | "loue"
  | "reserve";

export interface QuartierDetails {
  id: number;

  nom?: string | null;

  securite?: number | null;
  prix_moyen_m2?: number | null;

  ecoles?: string | null;
  transport?: string | null;

  biens_count?: number;

  distance_mer_km?: number | null;
  distance_aeroport_km?: number | null;

  [key: string]: unknown;
}

export interface Localisation {
  id: number;
  ville: string;
  quartier: string;
  latitude?: number | null;   
  longitude?: number | null;
  quartier_details?: QuartierDetails | null;
}

export interface BienImage {
  id: number;
  image: string | null;
  is_principale: boolean;
  ordre: number;
}

export interface Bien {
  id: number;

  localisation: Localisation | null;

  images: BienImage[];

  proprietaire?: string ;
  proprietaire_id?: number | null;

  agent?: number ;
  agent_nom: string;
  agent_verification: string | null;
  agent_telephone?: string;
  agent_whatsapp?: string;
  type_transaction?: "vente" | "location";

  titre: string;
  description?: string;

  prix: string | number;
  type_bien: string;

  surface: number;
  chambres: number;
  salles_de_bain: number;

  status: string;

  image_principale: string | null;
  
  latitude: number | null;   
  longitude: number | null;

  equipements?: string[];
  construit_en?: number | null;

  est_featured: boolean;
  est_favori?: boolean;

  date_creation: string;
  date_modification?: string;

  video_url?: string | null;
  url_visite_virtuelle?: string | null;

  is_active?: boolean;
  deleted_at?: string | null;
}

export interface BienDetail extends Bien {
  description: string;
  proprietaire?: string ;
  proprietaire_id?: number | null;

  agent_telephone?: string;
  agent_whatsapp?: string;

  equipements?: string[];
  prix_nuit?: string | number;
  construit_en?: number | null;

  video_url?: string | null;
  url_visite_virtuelle?: string | null;
}