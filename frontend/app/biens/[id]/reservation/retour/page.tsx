"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle, XCircle, Loader2, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStatutPaiement } from "@/hooks/use-paiement";

function ContenuRetour() {
  const params = useParams();
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref");          // ⬅️ l'UUID du PaiementVisite, mis par return_url

  const { data, isLoading, isError } = useStatutPaiement(ref);
  const statut = data?.status;
  const enAttente = !!ref && (isLoading || statut === "en_attente");

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl border border-border"
      >
        {enAttente && (
          <>
            <Loader2 size={48} className="animate-spin text-primary mx-auto mb-4" />
            <h1 className="text-xl font-bold text-foreground mb-2">Vérification du paiement...</h1>
            <p className="text-muted-foreground">Merci de patienter quelques instants.</p>
          </>
        )}

        {statut === "paye" && (
          <>
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }}>
              <CheckCircle size={64} className="text-green-500 mx-auto mb-4" />
            </motion.div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Paiement confirmé !</h1>
            <p className="text-muted-foreground mb-6">
              Votre réservation de visite a été enregistrée. L&apos;agent vous contactera sous peu pour fixer un créneau.
            </p>
            <div className="bg-muted p-4 rounded-xl mb-6 text-sm">
              <p className="font-semibold text-foreground">Prochaines étapes :</p>
              <ul className="text-muted-foreground mt-2 space-y-1">
                <li>• L&apos;agent validera votre demande</li>
                <li>• Vous recevrez un SMS de confirmation</li>
                <li>• Présentez-vous à la visite avec votre reçu</li>
              </ul>
            </div>
            <Link href={`/biens/${params.id}`}>
              <Button variant="outline" className="w-full gap-2">
                <Home size={16} /> Retour au bien
              </Button>
            </Link>
          </>
        )}

        {(isError || statut === "echoue" || !ref) && (
          <>
            <XCircle size={64} className="text-destructive mx-auto mb-4" />
            <h1 className="text-xl font-bold text-foreground mb-2">Paiement non abouti</h1>
            <p className="text-muted-foreground mb-6">
              {ref
                ? "Le paiement n'a pas pu être confirmé. Vous pouvez réessayer."
                : "Référence de paiement manquante dans l'URL."}
            </p>
            <Link href={`/biens/${params.id}`}>
              <Button variant="outline" className="w-full gap-2">
                <Home size={16} /> Retour au bien
              </Button>
            </Link>
          </>
        )}
      </motion.div>
    </main>
  );
}

export default function RetourPaiementPage() {
  return (
    <Suspense fallback={null}>  
      <ContenuRetour />
    </Suspense>
  );
}