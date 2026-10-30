"use client";
import type { QuartierDetails } from "@/types/bien";

import { MapPin, ShieldCheck, GraduationCap, Bus, Waves, Plane, Building2 } from "lucide-react";

// On crée une interface locale qui inclut les nouveaux champs de distance


interface Props {
  nomQuartier: string;
  ville: string;
  quartierData?: QuartierDetails | null;
}

export default function QuartierTouristique({ nomQuartier, ville, quartierData }: Props) {
  const securite = quartierData?.securite;
  const prixM2 = quartierData?.prix_moyen_m2;
  const ecoles = quartierData?.ecoles;
  const transport = quartierData?.transport;
  const nbBiens = quartierData?.biens_count;
  const distanceMer = quartierData?.distance_mer_km;
  const distanceAeroport = quartierData?.distance_aeroport_km;

  return (
    <div className="bg-white rounded-2xl p-6 border border-border mb-6">
      <div className="flex items-center gap-2 mb-6">
        <MapPin size={20} className="text-primary" />
        <div>
          <h2 className="text-lg font-semibold text-foreground">Le quartier : {nomQuartier}</h2>
          <p className="text-xs text-muted">{ville} — Guide rapide pour les visiteurs et investisseurs</p>
        </div>
      </div>

      {/* Grille de 3 colonnes sur Moyen écran, 2 sur petit écran */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        
        {/* 1. Sécurité */}
        <div className="bg-surface rounded-xl p-4 text-center">
          <ShieldCheck size={24} className="mx-auto mb-2 text-emerald-500" />
         {securite ? (
            <>
              <div className="text-2xl font-bold text-foreground">{securite}/5</div>
              <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                <div className="bg-emerald-500 h-1.5 rounded-full transition-all" style={{ width: `${securite * 20}%` }}></div>
              </div>
            </>
          ) : (
            <div className="text-sm text-muted mt-2">Non renseigné</div>
          )}
          <div className="text-xs text-muted mt-1">Sécurité</div>
        </div>

        {/* 2. Prix au m² */}
        <div className="bg-surface rounded-xl p-4 text-center">
          <Building2 size={24} className="mx-auto mb-2 text-blue-500" />
          {prixM2 ? (
            <div className="text-lg font-bold text-foreground">{prixM2.toLocaleString()} <span className="text-xs font-normal">FCFA</span></div>
          ) : (
            <div className="text-sm text-muted mt-2">Non renseigné</div>
          )}
          <div className="text-xs text-muted mt-1">Prix moyen / m²</div>
        </div>

        {/* 3. Distance de la mer (NOUVEAU) */}
        <div className="bg-surface rounded-xl p-4 text-center">
          <Waves size={24} className="mx-auto mb-2 text-cyan-500" />
          {distanceMer !== null && distanceMer !== undefined ? (
            <>
              <div className="text-2xl font-bold text-foreground">{distanceMer} <span className="text-sm font-normal">km</span></div>
              <div className="text-[10px] text-muted mt-1">De la mer (à vol d'oiseau)</div>
            </>
          ) : (
            <div className="text-sm text-muted mt-2">Non renseigné</div>
          )}
        </div>

        {/* 4. Distance Aéroport AIBD (NOUVEAU) */}
        <div className="bg-surface rounded-xl p-4 text-center">
          <Plane size={24} className="mx-auto mb-2 text-indigo-500" />
          {distanceAeroport !== null && distanceAeroport !== undefined ? (
            <>
              <div className="text-2xl font-bold text-foreground">{distanceAeroport} <span className="text-sm font-normal">km</span></div>
              <div className="text-[10px] text-muted mt-1">De l'AIBD (à vol d'oiseau)</div>
            </>
          ) : (
            <div className="text-sm text-muted mt-2">Non renseigné</div>
          )}
        </div>

        {/* 5. Écoles */}
        <div className="bg-surface rounded-xl p-4 text-center">
          <GraduationCap size={24} className="mx-auto mb-2 text-orange-500" />
          <div className="text-sm font-bold text-foreground line-clamp-2 min-h-[2.5rem] flex items-center justify-center">
            {ecoles ? (ecoles.length > 40 ? ecoles.slice(0, 40) + "..." : ecoles) : "Non renseigné"}
          </div>
          <div className="text-xs text-muted mt-1">Écoles proches</div>
        </div>

        {/* 6. Transport */}
        <div className="bg-surface rounded-xl p-4 text-center">
          <Bus size={24} className="mx-auto mb-2 text-purple-500" />
          <div className="text-sm font-bold text-foreground line-clamp-2 min-h-[2.5rem] flex items-center justify-center">
            {transport ? (transport.length > 40 ? transport.slice(0, 40) + "..." : transport) : "Non renseigné"}
          </div>
          <div className="text-xs text-muted mt-1">Transports</div>
        </div>

      </div>

      {/* Ligne d'informations supplémentaires */}
      {nbBiens !== undefined && nbBiens > 0 && (
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border text-xs text-muted">
          <MapPin size={12} />
          <span><strong className="text-foreground">{nbBiens}</strong> bien(s) disponible(s) dans ce quartier</span>
        </div>
      )}
      

      {/* Bloc Conseil SEO - Dynamique selon les distances */}
      {(prixM2 != null || distanceMer != null) && (
        <div className="mt-4 p-3 bg-blue-50 rounded-xl border border-blue-100 text-xs text-blue-800 flex items-start gap-2">
          <Plane size={14} className="mt-0.5 flex-shrink-0" />
          <p>
            <strong>Conseil Wuro Am :</strong> Le quartier {nomQuartier}
            {prixM2 != null && <> affiche un prix moyen de <strong>{prixM2.toLocaleString("fr-FR")} FCFA/m²</strong></>}
            {(prixM2 != null && distanceMer != null) && " et"}
            {distanceMer != null && distanceMer < 5 && <> est situé à seulement <strong>{distanceMer} km de la mer</strong> (proximité directe)</>}
            {distanceMer != null && distanceMer >= 5 && distanceMer < 15 && <> se trouve à <strong>{distanceMer} km de la mer</strong></>}.
            {securite != null && securite >= 4 && " C'est un choix judicieux pour un investissement locatif."}
          </p>
        </div>
      )}
    </div>
  );
}