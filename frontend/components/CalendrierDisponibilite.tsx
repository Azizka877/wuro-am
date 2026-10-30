"use client";

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

interface DateRange {
  debut: Date | null;
  fin: Date | null;
}

interface Props {
  prixNuit?: number; // Optionnel, si le bien est en location courte durée
  // datesIndisponibles: string[]; // Tu pourras passer les dates de l'API plus tard (format "YYYY-MM-DD")
}

export default function CalendrierDisponibilite({ prixNuit }: Props) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selection, setSelection] = useState<DateRange>({ debut: null, fin: null });

  const moisNoms = [
    "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
  ];
  const joursNoms = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  // Calcul des jours du mois
  const joursDuMois = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    // Ajuste pour commencer le lundi (0 = Lundi, 6 = Dimanche)
    let startDayOfWeek = firstDay.getDay() - 1;
    if (startDayOfWeek < 0) startDayOfWeek = 6; // Si c'est Dimanche (0), on met 6

    const days: (Date | null)[] = [];
    
    // Jours vides avant le 1er du mois
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    // Jours réels du mois
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }
    
    return days;
  }, [currentDate]);

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const handleDayClick = (day: Date) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    if (day < today) return; // Ne pas sélectionner le passé

    if (!selection.debut || (selection.debut && selection.fin)) {
      // Nouvelle sélection
      setSelection({ debut: day, fin: null });
    } else {
      // Sélection de la fin
      if (day > selection.debut) {
        setSelection({ ...selection, fin: day });
      } else {
        setSelection({ debut: day, fin: null });
      }
    }
  };

  const isSameDay = (d1: Date, d2: Date) => 
    d1.getFullYear() === d2.getFullYear() && 
    d1.getMonth() === d2.getMonth() && 
    d1.getDate() === d2.getDate();

  const isInRange = (day: Date) => {
    if (!selection.debut || !selection.fin) return false;
    return day > selection.debut && day < selection.fin;
  };

  // Calcul du nombre de nuits
  const nuits = useMemo(() => {
    if (!selection.debut || !selection.fin) return 0;
    const diffTime = Math.abs(selection.fin.getTime() - selection.debut.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }, [selection]);

  // Simule des dates déjà réservées (à remplacer par tes données API plus tard)
  const datesReservees = useMemo(() => {
    // Exemple : réserve le 15 et 16 du mois actuel pour la démo
    return [new Date(currentDate.getFullYear(), currentDate.getMonth(), 15), new Date(currentDate.getFullYear(), currentDate.getMonth(), 16)];
  }, [currentDate]);

  const isReserved = (day: Date) => datesReservees.some(d => isSameDay(d, day));

  return (
    <div className="bg-white rounded-2xl p-6 border border-border mb-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
            <CalendarDays size={20} className="text-purple-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Disponibilités</h2>
            {prixNuit && <p className="text-xs text-muted">{prixNuit.toLocaleString()} FCFA / nuit</p>}
          </div>
        </div>
        
        {/* Résumé de la sélection */}
        <div className="text-right">
          {selection.debut && selection.fin ? (
            <div>
              <p className="text-sm font-semibold text-foreground">{nuits} nuit(s)</p>
              {prixNuit && <p className="text-sm font-bold text-primary">{(nuits * prixNuit).toLocaleString()} FCFA</p>}
            </div>
          ) : (
            <p className="text-xs text-muted">Sélectionnez vos dates</p>
          )}
        </div>
      </div>

      <div className="border border-border rounded-xl p-4">
        {/* Navigation Mois */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="p-1 hover:bg-surface rounded-lg transition-colors">
            <ChevronLeft size={18} />
          </button>
          <h3 className="font-semibold text-foreground">
            {moisNoms[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h3>
          <button onClick={nextMonth} className="p-1 hover:bg-surface rounded-lg transition-colors">
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Jours de la semaine */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {joursNoms.map(jour => (
            <div key={jour} className="text-center text-xs font-medium text-muted py-2">
              {jour}
            </div>
          ))}
        </div>

        {/* Grille des jours */}
        <div className="grid grid-cols-7 gap-1">
          {joursDuMois.map((day, index) => {
            if (!day) return <div key={`empty-${index}`} className="h-10" />;

            const today = new Date();
            today.setHours(0,0,0,0);
            const isPast = day < today;
            const reserved = isReserved(day);
            const isDebut = selection.debut && isSameDay(day, selection.debut);
            const isFin = selection.fin && isSameDay(day, selection.fin);
            const inRange = isInRange(day);

            let bgColor = "hover:bg-primary/10 text-foreground cursor-pointer";
            if (isPast) bgColor = "text-muted/30 cursor-not-allowed";
            if (reserved) bgColor = "bg-red-50 text-red-300 line-through cursor-not-allowed";
            if (inRange) bgColor = "bg-primary/10 text-primary";
            if (isDebut || isFin) bgColor = "bg-primary text-white hover:bg-primary-hover";

            return (
              <button
                key={day.toISOString()}
                onClick={() => !isPast && !reserved && handleDayClick(day)}
                disabled={isPast || reserved}
                className={`h-10 rounded-lg text-sm font-medium transition-all flex items-center justify-center ${bgColor}`}
              >
                {day.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Légende */}
      <div className="flex items-center gap-4 mt-4 text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-primary" />
          <span>Sélection</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-red-50 border border-red-200" />
          <span>Réservé</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-primary/10 border border-primary/30" />
          <span>Période choisie</span>
        </div>
      </div>
    </div>
  );
}