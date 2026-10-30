"use client";

import { useState } from "react";
import { Calculator, TrendingUp, Banknote, Wallet } from "lucide-react";
import { useSimulateur, formatFcfa } from "@/hooks/use-simulateur";

interface Props {
  prix: number;
}

export default function SimulateurInvestissement({ prix }: Props) {
  // États des inputs (Valeurs par défaut réalistes pour le Sénégal)
  const [apport, setApport] = useState(30); // 30% d'apport
  const [duree, setDuree] = useState(20);  // 20 ans
  const [taux, setTaux] = useState(8.5);   // Taux approximatif au Sénégal
  const [loyer, setLoyer] = useState(Math.round(prix * 0.004)); // Loyer estimé = 0.4% du prix

  // Exécution des calculs
  const resultats = useSimulateur({
    prix,
    apportPourcentage: apport,
    dureeAnnees: duree,
    tauxInteret: taux,
    loyerMensuelEstime: loyer,
  });

  return (
    <div className="bg-white rounded-2xl p-6 border border-border mb-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
          <Calculator size={20} className="text-blue-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Simulateur d'investissement</h2>
          <p className="text-xs text-muted">Estimez la rentabilité de ce bien</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* ─── COLONNE GAUCHE : INPUTS ─── */}
        <div className="space-y-5">
          {/* Apport */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-secondary">Apport personnel</span>
              <span className="font-medium text-foreground">{apport}% ({formatFcfa(prix * apport / 100)})</span>
            </div>
            <input 
              type="range" 
              min="10" max="80" 
              value={apport} 
              onChange={(e) => setApport(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>

          {/* Durée */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-secondary">Durée du crédit</span>
              <span className="font-medium text-foreground">{duree} ans</span>
            </div>
            <input 
              type="range" 
              min="5" max="25" 
              value={duree} 
              onChange={(e) => setDuree(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>

          {/* Taux */}
          <div>
            <label className="block text-sm text-secondary mb-2">Taux d'intérêt estimé</label>
            <div className="relative">
              <input 
                type="number" 
                step="0.1"
                value={taux} 
                onChange={(e) => setTaux(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm pr-10"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">%</span>
            </div>
          </div>

          {/* Loyer estimé */}
          <div>
            <label className="block text-sm text-secondary mb-2">Loyer mensuel estimé</label>
            <input 
              type="number" 
              value={loyer} 
              onChange={(e) => setLoyer(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
            />
          </div>
        </div>

        {/* ─── COLONNE DROITE : RÉSULTATS ─── */}
        <div className="space-y-4">
          {/* Rentabilité */}
          <div className={`p-4 rounded-xl border ${resultats.rentabiliteBrute >= 6 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp size={16} className={resultats.rentabiliteBrute >= 6 ? 'text-emerald-600' : 'text-amber-600'} />
              <span className="text-xs text-secondary font-medium">Rentabilité Brute</span>
            </div>
            <div className={`text-2xl font-bold ${resultats.rentabiliteBrute >= 6 ? 'text-emerald-700' : 'text-amber-700'}`}>
              {resultats.rentabiliteBrute} %
            </div>
            <p className="text-xs text-muted mt-1">(vs ~3% à Paris)</p>
          </div>

          {/* Mensualité Banque */}
          <div className="p-4 rounded-xl bg-surface border border-border">
            <div className="flex items-center gap-2 mb-1">
              <Banknote size={16} className="text-primary" />
              <span className="text-xs text-secondary font-medium">Mensualité Banque</span>
            </div>
            <div className="text-xl font-bold text-foreground">
              {formatFcfa(resultats.mensualiteBanque)}
            </div>
          </div>

          {/* Cash-flow */}
          <div className={`p-4 rounded-xl border ${resultats.cashFlowMensuel >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-2 mb-1">
              <Wallet size={16} className={resultats.cashFlowMensuel >= 0 ? 'text-blue-600' : 'text-red-600'} />
              <span className="text-xs text-secondary font-medium">Cash-flow Mensuel</span>
            </div>
            <div className={`text-xl font-bold ${resultats.cashFlowMensuel >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
              {resultats.cashFlowMensuel >= 0 ? '+' : ''}{formatFcfa(resultats.cashFlowMensuel)}
            </div>
            <p className="text-xs text-muted mt-1">{resultats.cashFlowMensuel >= 0 ? "Le bien s'autofinance" : "Effort d'épargne mensuel"}</p>
          </div>
        </div>
      </div>
      
      <p className="text-[10px] text-muted/60 text-right mt-4">
        *Simulation indicative. Les taux et loyers réels peuvent varier.
      </p>
    </div>
  );
}