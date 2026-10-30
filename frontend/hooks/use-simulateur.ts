import { useMemo } from "react";

interface SimulateurInputs {
  prix: number;
  apportPourcentage: number;
  dureeAnnees: number;
  tauxInteret: number;
  loyerMensuelEstime: number;
}

export interface SimulateurResults {
  montantCredit: number;
  mensualiteBanque: number;
  rentabiliteBrute: number;
  cashFlowMensuel: number;
  loyerAnnuel: number;
}

export function useSimulateur({
  prix,
  apportPourcentage,
  dureeAnnees,
  tauxInteret,
  loyerMensuelEstime,
}: SimulateurInputs): SimulateurResults {
  return useMemo(() => {
    // Calcul du montant emprunté
    const apportMontant = (prix * apportPourcentage) / 100;
    const montantCredit = prix - apportMontant;

    // Calcul de la mensualité (Formule d'annuité constante)
    let mensualiteBanque = 0;
    if (montantCredit > 0 && dureeAnnees > 0) {
      const tauxMensuel = tauxInteret / 100 / 12;
      const nombreMois = dureeAnnees * 12;

      if (tauxMensuel === 0) {
        mensualiteBanque = montantCredit / nombreMois;
      } else {
        const puissance = Math.pow(1 + tauxMensuel, nombreMois);
        mensualiteBanque = montantCredit * (tauxMensuel * puissance) / (puissance - 1);
      }
    }

    // Calculs de rentabilité
    const loyerAnnuel = loyerMensuelEstime * 12;
    const rentabiliteBrute = prix > 0 ? (loyerAnnuel / prix) * 100 : 0;
    const cashFlowMensuel = loyerMensuelEstime - mensualiteBanque;

    return {
      montantCredit,
      mensualiteBanque: Math.round(mensualiteBanque),
      rentabiliteBrute: parseFloat(rentabiliteBrute.toFixed(2)),
      cashFlowMensuel: Math.round(cashFlowMensuel),
      loyerAnnuel: Math.round(loyerAnnuel),
    };
  }, [prix, apportPourcentage, dureeAnnees, tauxInteret, loyerMensuelEstime]);
}

// Utilitaire pour formater les nombres en FCFA
export const formatFcfa = (montant: number) => {
  return new Intl.NumberFormat("fr-FR").format(montant) + " FCFA";
};