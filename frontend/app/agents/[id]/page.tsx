// app/agents/[id]/page.tsx
"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useAgentProfile } from "@/hooks/use-agent";
import { ArrowLeft, MapPin, Phone,  Building2 } from "lucide-react";
import VerificationBadge from "@/components/VerificationBadge";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { Prix } from "@/components/Prix";

export default function AgentProfilePage() {
  const params = useParams();
  const agentId = Number(params.id);

  const { data: agent, isLoading } = useAgentProfile(agentId);

  if (isLoading) return <div className="min-h-screen pt-32 text-center">Chargement du profil...</div>;

  if (!agent) return <div className="min-h-screen pt-32 text-center">Agent introuvable.</div>;

  // L'API renvoie déjà les biens, on n'a pas besoin de refaire un appel
  const biens = agent.biens || [];

  return (
    <main className="min-h-screen bg-surface pt-16 pb-20">
      {/* Header */}
      <section className="bg-white border-b border-border">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <Link href="/biens" className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary mb-4">
            <ArrowLeft size={16} /> Retour
          </Link>
          
          <div className="flex flex-col md:flex-row items-start gap-6">
            <div className="w-24 h-24 bg-primary/10 rounded-2xl flex items-center justify-center text-3xl font-bold text-primary">
              {agent.nom_complet?.[0] || "A"}
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-foreground">{agent.nom_complet}</h1>
                <VerificationBadge statut={agent.verification_statut} />
              </div>
              <p className="text-muted-foreground">Agent Immobilier sur Wuro Am</p>
              
              <div className="flex flex-wrap gap-3 mt-4">
                <a href={`tel:${agent.telephone}`} className="flex items-center gap-2 px-4 py-2 bg-surface rounded-xl text-sm border border-border hover:border-primary transition-colors">
                  <Phone size={16} className="text-primary" /> {agent.telephone || "Non renseigné"}
                </a>
                <WhatsAppButton 
                  telephone={agent.whatsapp || agent.telephone || ""} 
                  label="Contacter sur WhatsApp"
                  className="!w-auto !border-emerald-500 !text-emerald-600 hover:!bg-emerald-50"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Biens de l'agent */}
      <section className="max-w-5xl mx-auto px-6 py-8">
        <h2 className="text-xl font-bold text-foreground mb-6">
          Biens en vente ({biens.length})
        </h2>

        {biens.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-muted border border-border">
            Cet agent n'a pas de bien actif actuellement.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {biens.map((bien: any) => (
              <Link 
                key={bien.id} 
                href={`/biens/${bien.id}`}
                className="group bg-white rounded-2xl overflow-hidden border border-border hover:shadow-lg transition-all"
              >
                <div className="relative aspect-[16/10] bg-surface overflow-hidden">
                  {bien.image_principale ? (
                    <Image src={bien.image_principale} alt={bien.titre} fill className="object-cover group-hover:scale-105 transition-transform" sizes="(max-width: 768px) 100vw, 33vw" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Building2 size={32} className="text-muted/30" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="text-primary font-bold">
                    <Prix montant={bien.prix} className="text-lg font-bold text-emerald-600" />
                  </div>
                  <h3 className="font-medium text-foreground mt-1 line-clamp-1 group-hover:text-primary transition-colors">
                    {bien.titre}
                  </h3>
                  <div className="flex items-center gap-1 text-muted text-xs mt-2">
                    <MapPin size={12} />
                    {bien.localisation?.ville}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}