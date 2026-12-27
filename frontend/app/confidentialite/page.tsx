import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Politique de confidentialité — Wuro Am",
  description:
    "Comment Wuro Am collecte, utilise et protège vos données personnelles : comptes, favoris, messagerie, dossiers locataires et paiements via PayDunya.",
};

function Section({
  id,
  titre,
  children,
}: {
  id: string;
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-xl font-semibold text-foreground mb-3">{titre}</h2>
      <div className="text-secondary text-sm leading-relaxed space-y-3">
        {children}
      </div>
    </section>
  );
}

export default function ConfidentialitePage() {
  return (
    <main className="min-h-screen bg-surface pt-24 pb-20">
      {/* En-tête */}
      <section className="bg-white border-b border-border">
        <div className="max-w-3xl mx-auto px-6 py-12 text-center">
          <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-3">
            Politique de <span className="text-gradient">confidentialité</span>
          </h1>
          <p className="text-secondary max-w-xl mx-auto">
            Wuro Am (« Notre Maison » en pulaar) protège vos données
            personnelles. Cette page explique ce que nous collectons, pourquoi,
            avec qui, et comment exercer vos droits.
          </p>
        </div>
      </section>

      {/* Corps */}
      <div className="max-w-3xl mx-auto px-6 py-12 space-y-10">
        <Section id="editeur" titre="1. Éditeur du site">
          <p>
            Wuro Am — plateforme de mise en relation immobilière au Sénégal.
            Contact : <span className="text-foreground">contact@wuroam.sn</span> —
            +221 77 000 00 00 — Dakar, Sénégal.
          </p>
        </Section>

        <Section id="donnees" titre="2. Données que nous collectons">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong className="text-foreground">Compte utilisateur</strong> :
              nom, prénom, nom d&apos;utilisateur, adresse e-mail, numéro de
              téléphone (et WhatsApp si renseigné), photo de profil, ville, bio.
            </li>
            <li>
              <strong className="text-foreground">Annonces publiées par les agents</strong> :
              description et photos des biens, moyens de contact du bien.
            </li>
            <li>
              <strong className="text-foreground">Usage du service</strong> :
              favoris, alertes de recherche, comparaisons, avis sur les biens,
              rendez-vous et réservations de visites.
            </li>
            <li>
              <strong className="text-foreground">Messagerie</strong> :
              conversations écrites et messages vocaux échangés avec les
              propriétaires ou agents.
            </li>
            <li>
              <strong className="text-foreground">Dossier locataire</strong> :
              pièces justificatives que vous choisissez de déposer pour un
              dossier de location.
            </li>
            <li>
              <strong className="text-foreground">Paiements</strong> : les
              transactions sont traitées par PayDunya ; Wuro Am ne stocke jamais
              vos coordonnées bancaires.
            </li>
            <li>
              <strong className="text-foreground">Formulaire de contact</strong> :
              nom, e-mail, téléphone, sujet et message.
            </li>
          </ul>
        </Section>

        <Section id="cookies" titre="3. Cookies et stockage local">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Un cookie technique <em>httpOnly</em> de session
              (<code className="text-foreground">refresh_token</code>) permet
              de maintenir votre connexion en toute sécurité.
            </li>
            <li>
              Le stockage local de votre navigateur conserve uniquement votre
              profil de session, votre préférence de devise et votre liste de
              comparaison.
            </li>
            <li>
              Aucun cookie publicitaire ni outil de suivi tiers (tracking)
              n&apos;est utilisé par Wuro Am.
            </li>
          </ul>
        </Section>

        <Section id="sous-traitants" titre="4. Hébergement et sous-traitants">
          <p>
            Vos données sont traitées par des prestataires techniques : Vercel
            (hébergement du site), Clever Cloud (hébergement de l&apos;API),
            Neon (base de données PostgreSQL), Cloudinary (hébergement des
            images, documents et messages vocaux), PayDunya (paiements) et
            OpenStreetMap (fonds de carte). Les pages de détail d&apos;un bien
            peuvent intégrer des contenus tiers de visite virtuelle (YouTube,
            Matterport, Kuula) qui sont responsables de leurs propres
            traitements.
          </p>
        </Section>

        <Section id="finalites" titre="5. Finalités et durées">
          <p>
            Les données servent exclusivement au fonctionnement du service :
            création de compte, publication et consultation d&apos;annonces,
            mise en contact, gestion des favoris et alertes, organisation des
            visites, suivi des dossiers de location et traitement des paiements.
            Elles sont conservées pendant la durée d&apos;utilisation de votre
            compte, puis effacées dans un délai raisonnable après la
            suppression du compte, sauf obligation légale contraire.
          </p>
        </Section>

        <Section id="droits" titre="6. Vos droits">
          <p>
            Vous disposez d&apos;un droit d&apos;accès, de rectification,
            d&apos;effacement, d&apos;opposition et de limitation du
            traitement de vos données, ainsi que du droit de retirer votre
            consentement à tout moment. Pour les exercer, écrivez à{" "}
            <span className="text-foreground">contact@wuroam.sn</span> ou
            supprimez votre compte directement depuis votre profil.
          </p>
          <p>
            Cadre légal : loi sénégalaise n° 2008-12 du 12 février 2008 sur la
            protection des données à caractère personnel (autorité de
            contrôle :{" "}
            <a
              href="https://www.cdp.sn"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Commission de Protection des Données Personnelles — cdp.sn
            </a>
            ) et, pour les visiteurs européens, Règlement général sur la
            protection des données (RGPD).
          </p>
        </Section>

        <Section id="securite" titre="7. Sécurité">
          <p>
            Les échanges avec nos serveurs sont chiffrés (HTTPS), les tokens
            de session sont protégés et l&apos;accès à votre compte requiert
            une authentification. Aucun système n&apos;étant absolument sûr,
            si vous suspectez une anomalie, contactez-nous sans délai à{" "}
            <span className="text-foreground">contact@wuroam.sn</span>.
          </p>
        </Section>

        <Section id="modifications" titre="8. Modifications">
          <p>
            La présente politique peut être mise à jour pour suivre
            l&apos;évolution du service. La date de dernière révision est
            indiquée en bas de page ; la version en ligne fait foi.
          </p>
        </Section>

        <p className="text-xs text-muted text-center pt-2">
          Dernière révision : décembre 2026 —{" "}
          <Link href="/conditions" className="text-primary hover:underline">
            Conditions d&apos;utilisation
          </Link>
        </p>
      </div>
    </main>
  );
}
