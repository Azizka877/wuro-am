import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Conditions d'utilisation — Wuro Am",
  description:
    "Les conditions d'utilisation de la plateforme Wuro Am : accès, annonces, paiements via PayDunya, responsabilités et droit sénégalais.",
};

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="scroll-mt-24">
      <h2 className="text-xl font-semibold text-foreground mb-3">{titre}</h2>
      <div className="text-secondary text-sm leading-relaxed space-y-3">
        {children}
      </div>
    </section>
  );
}

export default function ConditionsPage() {
  return (
    <main className="min-h-screen bg-surface pt-24 pb-20">
      {/* En-tête */}
      <section className="bg-white border-b border-border">
        <div className="max-w-3xl mx-auto px-6 py-12 text-center">
          <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-3">
            Conditions <span className="text-gradient">d&apos;utilisation</span>
          </h1>
          <p className="text-secondary max-w-xl mx-auto">
            Ces conditions encadrent votre utilisation de Wuro Am. En naviguant
            sur le site ou en créant un compte, vous les acceptez sans réserve.
          </p>
        </div>
      </section>

      {/* Corps */}
      <div className="max-w-3xl mx-auto px-6 py-12 space-y-10">
        <Section titre="1. Objet du service">
          <p>
            Wuro Am est une plateforme de mise en relation immobilière au
            Sénégal : elle permet de publier, rechercher, comparer des biens
            (appartements, villas, terrains), d&apos;échanger avec les
            propriétaires ou leurs agents et d&apos;organiser des visites.
            Wuro Am n&apos;est ni propriétaire, ni mandataire des biens
            affichés : elle ne garantit pas la conclusion d&apos;une
            transaction et n&apos;intervient pas dans les contrats conclus
            entre les parties.
          </p>
        </Section>

        <Section titre="2. Compte utilisateur">
          <p>
            La création d&apos;un compte demande un nom, une adresse e-mail et
            un numéro de téléphone exacts. Vous êtes responsable de la
            confidentialité de vos identifiants et de toute activité réalisée
            depuis votre compte. Les comptes créés en tant qu&apos;agent
            permettent de publier des annonces ; cette faculté peut être
            suspendue en cas d&apos;abus (fausses annonces, contenus
            illicites, usurpation).
          </p>
        </Section>

        <Section titre="3. Annonces et contenus publiés">
          <p>
            Vous restez seul responsable des informations, photos, documents et
            messages que vous publiez. Vous vous engagez à détenir les droits
            sur ces contenus, à ne publier que des annonces conformes à la
            réalité et à respecter la législation en vigueur. Les avis et
            messages à caractère diffamatoire, discriminatoire ou frauduleux
            peuvent être retirés sans préavis.
          </p>
        </Section>

        <Section titre="4. Paiements">
          <p>
            Les paiements éventuels (services payants, réservation) sont
            traités par le prestataire PayDunya. Wuro Am ne stocke aucune donnée
            bancaire. En cas de litige relatif à un paiement, vous pouvez nous
            écrire à contact@wuroam.sn ; les remboursements éventuels
            interviennent selon les modalités du service concerné.
          </p>
        </Section>

        <Section titre="5. Responsabilité et disponibilité">
          <p>
            Le service est fourni « en l&apos;état ». Nous nous efforçons
            d&apos;assurer sa disponibilité mais ne garantissons pas un accès
            ininterrompu, notamment en cas de maintenance, de panne de nos
            hébergeurs ou de force majeure. Notre responsabilité ne saurait
            être engagée pour les dommages indirects liés à l&apos;utilisation
            du site.
          </p>
        </Section>

        <Section titre="6. Propriété intellectuelle">
          <p>
            La marque Wuro Am, le design et le contenu du site sont protégés.
            Toute reproduction ou réutilisation non autorisée est interdite.
            Vous conservez la propriété de vos contenus et nous accordez le
            droit technique de les afficher sur la plateforme.
          </p>
        </Section>

        <Section titre="7. Liens et intégrations tiers">
          <p>
            Le site peut intégrer des contenus externes (visites virtuelles,
            cartes). Ces services relèvent de leurs propres conditions et
            Wuro Am n&apos;est pas responsable de leur contenu.
          </p>
        </Section>

        <Section titre="8. Modifications et droit applicable">
          <p>
            Ces conditions peuvent évoluer ; la version en ligne fait foi.
            Elles sont soumises au droit sénégalais et tout litige relève des
            tribunaux compétents du Sénégal. Pour toute question :
            contact@wuroam.sn.
          </p>
        </Section>

        <p className="text-xs text-muted text-center pt-2">
          Dernière révision : décembre 2026 —{" "}
          <Link
            href="/confidentialite"
            className="text-primary hover:underline"
          >
            Politique de confidentialité
          </Link>
        </p>
      </div>
    </main>
  );
}
