"use client";

import Link from "next/link";
import { Bell, BellOff, Pause, Play, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAlertes, useModifierAlerte, useSupprimerAlerte } from "@/hooks/use-alertes";
import type { Alerte } from "@/hooks/use-alertes";

const FMT = new Intl.NumberFormat("fr-FR");

function resumePrix(a: Alerte) {
  if (a.prix_min && a.prix_max) return `${FMT.format(a.prix_min)} – ${FMT.format(a.prix_max)} FCFA`;
  if (a.prix_min) return `à partir de ${FMT.format(a.prix_min)} FCFA`;
  if (a.prix_max) return `jusqu'à ${FMT.format(a.prix_max)} FCFA`;
  return "Tous les prix";
}

function resumeCriteres(a: Alerte) {
  const tx = a.type_transaction === "vente" ? "Achat" : a.type_transaction === "location" ? "Location" : "Achat & location";
  const tb = a.type_bien ? a.type_bien.charAt(0).toUpperCase() + a.type_bien.slice(1) : "Tous les types";
  const m = [tb, tx, a.ville || "Partout", resumePrix(a)];
  if (a.surface_min) m.push(`${a.surface_min} m² min`);
  if (a.chambres) m.push(`${a.chambres}+ chambres`);
  return m.join(" · ");
}

export default function MesAlertesPage() {
  const { data: alertes, isLoading, isError } = useAlertes();
  const modifier = useModifierAlerte();
  const supprimer = useSupprimerAlerte();

  if (isLoading) return <p className="p-8 text-sm text-muted-foreground">Chargement…</p>;
  if (isError) return <p className="p-8 text-sm text-accent-red">Connecte-toi pour voir tes alertes.</p>;

  return (
    <main className="mx-auto max-w-3xl pt-16 px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Bell size={22} /> Mes alertes</h1>
          <p className="text-sm text-muted-foreground mt-1">Sois prévenue dès qu&apos;un bien correspondant est publié.</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/biens"><Plus size={14} /> Nouvelle alerte</Link>
        </Button>
      </div>

      {alertes!.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <BellOff className="mx-auto mb-3 text-muted-foreground" size={28} />
          <p className="font-medium">Aucune alerte pour l&apos;instant</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4">Configure tes filtres sur /biens puis clique sur « Me prévenir ».</p>
          <Button asChild><Link href="/biens">Parcourir les biens</Link></Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {alertes!.map((a) => (
            <li key={a.id} className="rounded-xl border border-border bg-background p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${a.active ? "bg-green-500" : "bg-gray-400"}`} />
                    <p className="font-medium">{resumeCriteres(a)}</p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Créée le {new Date(a.cree_le).toLocaleDateString("fr-FR")}
                    {a.telephone_whatsapp ? ` · WhatsApp : ${a.telephone_whatsapp}` : ""}
                    {" · Dernière notif : "}
                    {a.derniere_notif ? new Date(a.derniere_notif).toLocaleDateString("fr-FR") : "jamais"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${a.active ? "text-green-600 border-green-200 bg-green-50" : "text-muted-foreground"}`}>
                    {a.active ? "Active" : "En pause"}
                  </span>
                  <Button variant="outline" size="sm" disabled={modifier.isPending}
                    onClick={() => modifier.mutate({ id: a.id, active: !a.active })}>
                    {a.active ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Reprendre</>}
                  </Button>
                  <Button variant="ghost" size="sm" className="text-accent-red" disabled={supprimer.isPending}
                    onClick={() => { if (confirm("Supprimer cette alerte ?")) supprimer.mutate(a.id); }}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}