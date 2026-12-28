"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams, usePathname  } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, MapPin, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { RangeSlider } from "@/components/ui/range-slider";
import { useLocalisationSearch } from "@/hooks/use-localisations";
import BoutonAlerte from "../BoutonAlerte";

const TYPE_OPTIONS = [
  { value: "appartement", label: "Appartement" },
  { value: "villa", label: "Villa" },
  { value: "terrain", label: "Terrain" },
  { value: "bureau", label: "Bureau" },
  { value: "maison", label: "Maison" },
];

const CHAMBRES_OPTIONS = [1, 2, 3, 4];
const MAX_PRICE = 500_000_000;
const MAX_SURFACE = 2000;

export default function PropertyFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedLocation, setSelectedLocation] = useState(searchParams.get("ville") || "");
  const [typeBien, setTypeBien] = useState(searchParams.get("type_bien") || "");
  const [chambres, setChambres] = useState<number | null>(
    searchParams.get("chambres") ? Number(searchParams.get("chambres")) : null
  );
  const [prixRange, setPrixRange] = useState<[number, number]>([
    Number(searchParams.get("prix_min") || 0),
    Number(searchParams.get("prix_max") || MAX_PRICE),
  ]);
  const [surfaceRange, setSurfaceRange] = useState<[number, number]>([
    Number(searchParams.get("surface_min") || 0),
    Number(searchParams.get("surface_max") || MAX_SURFACE),
  ]);
  const [openLocation, setOpenLocation] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");

  // Panneau avancé (prix, surface, chambres) : replié par défaut en mobile —
  // ouvert il remplissait l'écran et masquait la liste des biens.
  // Au-delà de md, il reste toujours visible (classe md:grid).
  const [panneauAvanceOuvert, setPanneauAvanceOuvert] = useState(false);

  const { data: locations = [] } = useLocalisationSearch(locationQuery);

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    setSelectedLocation(searchParams.get("ville") || "");
    setTypeBien(searchParams.get("type_bien") || "");
    setChambres(searchParams.get("chambres") ? Number(searchParams.get("chambres")) : null);
    setPrixRange([
      Number(searchParams.get("prix_min") || 0),
      Number(searchParams.get("prix_max") || MAX_PRICE),
    ]);
    setSurfaceRange([
      Number(searchParams.get("surface_min") || 0),
      Number(searchParams.get("surface_max") || MAX_SURFACE),
    ]);
  }, [searchParams]);

 const applyFilters = useCallback(() => {
  const params = new URLSearchParams();

  // ⚠️ Préserve le contexte Acheter/Louer de la navbar, sinon le push l'effacerait
  const typeTransaction = searchParams.get("type_transaction") || "";
  if (typeTransaction) params.set("type_transaction", typeTransaction);

  if (search) params.set("search", search);
  if (selectedLocation) params.set("ville", selectedLocation);
  if (typeBien) params.set("type_bien", typeBien);
  if (chambres) params.set("chambres", chambres.toString());
  if (prixRange[0] > 0) params.set("prix_min", prixRange[0].toString());
  if (prixRange[1] < MAX_PRICE) params.set("prix_max", prixRange[1].toString());
  if (surfaceRange[0] > 0) params.set("surface_min", surfaceRange[0].toString());
  if (surfaceRange[1] < MAX_SURFACE) params.set("surface_max", surfaceRange[1].toString());

  // Garde-fou : ne push que si l'URL change vraiment (pas de push au montage,
  // pas de push quand c'est un autre composant qui a changé l'URL)
  const nouvelleUrl = `/biens?${params.toString()}`;
  const urlActuelle = `${pathname}?${searchParams.toString()}`;
  if (nouvelleUrl === urlActuelle) return;

  router.push(nouvelleUrl);
}, [search, selectedLocation, typeBien, chambres, prixRange, surfaceRange, router, searchParams, pathname]);
  useEffect(() => {
    const timer = setTimeout(applyFilters, 400);
    return () => clearTimeout(timer);
  }, [applyFilters]);

  const resetFilters = () => {
    setSearch("");
    setSelectedLocation("");
    setTypeBien("");
    setChambres(null);
    setPrixRange([0, MAX_PRICE]);
    setSurfaceRange([0, MAX_SURFACE]);
    router.push("/biens");
  };

  const hasActiveFilters =
    search || selectedLocation || typeBien || chambres ||
    prixRange[0] > 0 || prixRange[1] < MAX_PRICE ||
    surfaceRange[0] > 0 || surfaceRange[1] < MAX_SURFACE;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            placeholder="Rechercher un bien..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <Popover open={openLocation} onOpenChange={setOpenLocation}>
          <PopoverTrigger  asChild> 
            <Button variant="outline" role="combobox" className="min-w-[200px] justify-between">
              <div className="flex items-center gap-2">
                <MapPin size={14} />
                {selectedLocation || "Toutes les villes"}
              </div>
              {selectedLocation && (
                <X size={14} className="ml-2 hover:text-destructive"
                  onClick={(e) => { e.stopPropagation(); setSelectedLocation(""); }} />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0">
            <Command>
              <CommandInput
                placeholder="Rechercher une ville ou quartier..."
                value={locationQuery}
                onValueChange={setLocationQuery}
              />
              <CommandList>
                <CommandEmpty>Aucun résultat.</CommandEmpty>
                <CommandGroup>
                  {locations.map((loc) => (
                    <CommandItem
                      key={loc.id}
                      value={`${loc.ville}-${loc.quartier || ""}`}
                      onSelect={() => { setSelectedLocation(loc.ville); setOpenLocation(false); }}
                    >
                      <MapPin size={14} className="mr-2 text-muted-foreground" />
                      {loc.quartier ? `${loc.quartier}, ` : ""}{loc.ville}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <div className="flex items-center gap-1 flex-wrap">
          {TYPE_OPTIONS.map((type) => (
            <button
              key={type.value}
              onClick={() => setTypeBien(typeBien === type.value ? "" : type.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                typeBien === type.value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:border-primary/50"
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
        <BoutonAlerte />
        <AnimatePresence>
          {hasActiveFilters && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
              <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1">
                <RotateCcw size={14} /> Réinit.
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Toggle des filtres avancés — mobile uniquement (md:hidden) */}
      <button
        onClick={() => setPanneauAvanceOuvert((o) => !o)}
        className="md:hidden flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg text-sm font-medium border border-border bg-muted/40 text-muted-foreground"
        aria-expanded={panneauAvanceOuvert}
      >
        <SlidersHorizontal size={14} />
        {panneauAvanceOuvert
          ? "Masquer les filtres avancés"
          : "Filtres avancés (prix, surface, chambres)"}
      </button>

      <div
        className={`${panneauAvanceOuvert ? "grid" : "hidden"} md:grid md:grid-cols-2 lg:grid-cols-3 gap-6 p-4 bg-muted/30 rounded-xl border border-border`}
      >
        <RangeSlider
          label="Fourchette de prix (FCFA)"
          min={0} max={MAX_PRICE} step={5_000_000}
          value={prixRange} onValueChange={setPrixRange}
          formatValue={(v) => `${(v / 1_000_000).toFixed(0)}M FCFA`}
        />
        <RangeSlider
          label="Surface (m²)"
          min={0} max={MAX_SURFACE} step={10}
          value={surfaceRange} onValueChange={setSurfaceRange}
          formatValue={(v) => `${v} m²`}
        />
        <div className="space-y-3">
          <div className="text-sm font-medium text-foreground">Chambres minimum</div>
          <div className="flex items-center gap-2">
            {CHAMBRES_OPTIONS.map((n) => (
              <button
                key={n}
                onClick={() => setChambres(chambres === n ? null : n)}
                className={`w-10 h-10 rounded-lg text-sm font-medium transition-all border ${
                  chambres === n
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover:border-primary/50"
                }`}
              >
                {n}+
              </button>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {hasActiveFilters && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Filtres actifs :</span>
            {search && <Badge variant="secondary" className="gap-1">{search}<X size={12} className="cursor-pointer" onClick={() => setSearch("")} /></Badge>}
            {selectedLocation && <Badge variant="secondary" className="gap-1"><MapPin size={10} />{selectedLocation}<X size={12} className="cursor-pointer" onClick={() => setSelectedLocation("")} /></Badge>}
            {typeBien && <Badge variant="secondary" className="gap-1">{TYPE_OPTIONS.find(t => t.value === typeBien)?.label}<X size={12} className="cursor-pointer" onClick={() => setTypeBien("")} /></Badge>}
            {chambres && <Badge variant="secondary" className="gap-1">{chambres}+ chambres<X size={12} className="cursor-pointer" onClick={() => setChambres(null)} /></Badge>}
            {(prixRange[0] > 0 || prixRange[1] < MAX_PRICE) && (
              <Badge variant="secondary" className="gap-1">
                {(prixRange[0] / 1_000_000).toFixed(0)}M - {(prixRange[1] / 1_000_000).toFixed(0)}M FCFA
                <X size={12} className="cursor-pointer" onClick={() => setPrixRange([0, MAX_PRICE])} />
              </Badge>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}