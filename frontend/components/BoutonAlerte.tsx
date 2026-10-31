"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreerAlerte } from "@/hooks/use-alertes";

export default function BoutonAlerte() {
  const params = useSearchParams();
  const [whatsapp, setWhatsatsapp] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const creer = useCreerAlerte();

  const activer = () => {
    const num = (k: string) => (params.get(k) ? Number(params.get(k)) : null);
    creer.mutate(
      {
        type_transaction: params.get("type_transaction") || "",
        type_bien: params.get("type_bien") || "",
        ville: params.get("ville") || "",
        prix_min: num("prix_min"),
        prix_max: num("prix_max"),
        surface_min: num("surface_min"),
        telephone_whatsapp: whatsapp,
      },
      { onSuccess: () => setOuvert(false) }
    );
  };

  return (
    <div className="relative">
      <Button variant="outline" size="sm" className="gap-2" onClick={() => setOuvert(!ouvert)}>
        <Bell size={14} /> Me prévenir
      </Button>
      {ouvert && (
        <div className="absolute right-0 mt-2 w-72 z-20 bg-white border border-border rounded-xl shadow-lg p-4 space-y-3">
          <p className="text-xs text-muted-foreground">
            Une notification dès qu&apos;un bien correspondant à ces filtres est publié.
          </p>
          <Input
            placeholder="WhatsApp (optionnel)"
            value={whatsapp}
            onChange={(e) => setWhatsatsapp(e.target.value)}
          />
          {creer.isError && (
            <p className="text-xs text-accent-red">
              Déjà existante ou non connectée — vérifie tes filtres.
            </p>
          )}
          <Button className="w-full" onClick={activer} disabled={creer.isPending}>
            {creer.isPending ? "…" : creer.isSuccess ? <><Check size={14} /> Activée</> : "Activer l'alerte"}
          </Button>
        </div>
      )}
    </div>
  );
}