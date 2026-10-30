"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
} from "react-phone-number-input";
import type { CountryCode } from "libphonenumber-js";
import fr from "react-phone-number-input/locale/fr.json";

import { ChevronDown, Search } from "lucide-react";

interface PhoneFieldProps {
  value: string; // E.164 complet (ex: "+221771234567") ou ""
  onChange: (value: string) => void;
  placeholder?: string;
}

interface PaysOption {
  code: CountryCode;
  nom: string;
  indicatif: string;
}

export default function PhoneField({
  value,
  onChange,
  placeholder = "77 123 45 67",
}: PhoneFieldProps) {
  const [pays, setPays] = useState<CountryCode>("SN");
  const [numero, setNumero] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const conteneurRef = useRef<HTMLDivElement>(null);

  // Quand le parent vide le formulaire (envoi réussi), on repart de zéro
  useEffect(() => {
    if (value === "") {
      setNumero("");
    }
  }, [value]);

  const noms = fr as Record<string, string>;

  const options = useMemo<PaysOption[]>(() => {
    const liste = getCountries().map((code) => ({
      code,
      nom: noms[code] ?? code,
      indicatif: "+" + getCountryCallingCode(code),
    }));
    liste.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    const senegal = liste.find((p) => p.code === "SN");
    return senegal ? [senegal, ...liste.filter((p) => p.code !== "SN")] : liste;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resultats = useMemo<PaysOption[]>(() => {
    const q = recherche.trim().toLowerCase().replace("+", "");
    if (!q) return options;
    return options.filter(
      (p) =>
        p.nom.toLowerCase().includes(q) ||
        p.indicatif.replace("+", "").includes(q)
    );
  }, [options, recherche]);

  // Fermer le dropdown au clic extérieur
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent) => {
      if (!conteneurRef.current?.contains(e.target as Node)) {
        setOuvert(false);
        setRecherche("");
      }
    };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [ouvert]);

  function emettre(paysChoisi: CountryCode, num: string) {
    const chiffres = num.replace(/[^0-9]/g, "").replace(/^0+/, "");
    onChange(
      chiffres === ""
        ? ""
        : `+${getCountryCallingCode(paysChoisi)}${chiffres}`
    );
  }

  function choisirPays(nouveauPays: CountryCode) {
    setPays(nouveauPays);
    setOuvert(false);
    setRecherche("");
    emettre(nouveauPays, numero);
  }

  const chiffres = numero.replace(/[^0-9]/g, "");
  const invalide =
    chiffres.length >= 4 && value !== "" && !isValidPhoneNumber(value);

  return (
    <div ref={conteneurRef} className="relative">
      <div
        className={`flex items-stretch w-full rounded-xl border bg-surface overflow-hidden transition-colors ${
          invalide
            ? "border-red-400"
            : "border-border focus-within:border-primary"
        }`}
      >
        {/* Sélecteur d'indicatif */}
        <button
          type="button"
          onClick={() => setOuvert((o) => !o)}
          className="flex shrink-0 items-center gap-1 px-3 border-r border-border text-sm text-foreground hover:bg-white/60"
        >
          <span>+{getCountryCallingCode(pays)}</span>
          <ChevronDown size={14} className="text-secondary" />
        </button>

        {/* Numéro national */}
        <input
          type="tel"
          required
          inputMode="tel"
          autoComplete="tel"
          value={numero}
          onChange={(e) => {
            setNumero(e.target.value);
            emettre(pays, e.target.value);
          }}
          placeholder={placeholder}
          className="w-full px-3 py-3 bg-transparent text-sm text-foreground focus:outline-none"
        />
      </div>

      {invalide && (
        <p className="mt-1 text-xs text-red-500">
          Numéro invalide pour l&apos;indicatif choisi.
        </p>
      )}

      {/* Dropdown recherche de pays */}
      {ouvert && (
        <div className="absolute z-30 mt-1 w-full rounded-xl border border-border bg-white shadow-lg overflow-hidden">
          <div className="p-2 border-b border-border">
            <div className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2">
              <Search size={14} className="text-secondary" />
              <input
                autoFocus
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Rechercher un pays ou un indicatif…"
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
          </div>

          <ul className="max-h-64 overflow-y-auto">
            {resultats.map((p) => (
              <li key={p.code}>
                <button
                  type="button"
                  onClick={() => choisirPays(p.code)}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-surface ${
                    p.code === pays
                      ? "font-medium text-primary"
                      : "text-foreground"
                  }`}
                >
                  <span>{p.nom}</span>
                  <span className="text-secondary">{p.indicatif}</span>
                </button>
              </li>
            ))}
            {resultats.length === 0 && (
              <li className="px-3 py-4 text-center text-sm text-secondary">
                Aucun pays trouvé.
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}