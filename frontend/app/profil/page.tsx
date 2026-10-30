"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
   User as UserIcon, Lock, AlertCircle, CheckCircle2, Info, Save,
} from "lucide-react";
import { isValidPhoneNumber } from "react-phone-number-input";
import { useAuthStore } from "@/stores/auth-store";
import { useUpdateProfile, useChangePassword } from "@/hooks/use-auth";
import { extractApiError } from "@/lib/api-errors";
import PhoneField from "@/components/PhoneField";
import type { User } from "@/types/user"

// Les numéros créés avant le chantier PhoneField sont stockés sans indicatif
// ("772345678"). App sénégalaise d'abord : on normalise vers +221 au chargement.
// L'utilisateur voit le résultat dans le composant et peut corriger le pays.
function normaliserTelephone(v: string): string {
  if (!v) return "";
  if (v.startsWith("+")) return v;
  const chiffres = v.replace(/\D/g, "").replace(/^0+/, "");
  return chiffres ? `+221${chiffres}` : "";
}

const champClass =
  "w-full px-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition";
const labelClass = "block text-sm font-medium text-secondary mb-1.5";
const carteClass =
  "bg-white border border-border rounded-2xl p-6 md:p-8 shadow-sm";
const erreurBox =
  "flex items-start gap-2 p-3 mb-4 rounded-xl bg-red-50 border border-red-200 text-sm text-accent-red";
const succesBox =
  "flex items-start gap-2 p-3 mb-4 rounded-xl bg-green-50 border border-green-200 text-sm text-green-700";

function ProfilInfosForm({ user }: { user: User }) {
  const updateProfil = useUpdateProfile();
  const [form, setForm] = useState({
    first_name: user.first_name ?? "",
    last_name: user.last_name ?? "",
    telephone: normaliserTelephone(user.telephone ?? ""),
    whatsapp: normaliserTelephone(user.whatsapp ?? ""),
    ville: user.ville ?? "",
    bio: user.bio ?? "",
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    // Champs optionnels : validés seulement s'ils sont remplis.
    // Un numéro invalide est déjà signalé en rouge par PhoneField.
    if (form.telephone && !isValidPhoneNumber(form.telephone)) return;
    if (form.whatsapp && !isValidPhoneNumber(form.whatsapp)) return;
    updateProfil.mutate({
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      telephone: form.telephone,
      whatsapp: form.whatsapp,
      ville: form.ville.trim(),
      bio: form.bio.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className={carteClass}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <UserIcon size={20} className="text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Informations personnelles
          </h2>
          <p className="text-sm text-secondary">
            Ces informations apparaissent sur vos annonces.
          </p>
        </div>
      </div>

      {updateProfil.isError && (
        <div role="alert" className={erreurBox}>
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{extractApiError(updateProfil.error)}</span>
        </div>
      )}
      {updateProfil.isSuccess && (
        <div className={succesBox}>
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <span>Profil mis à jour.</span>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="first_name" className={labelClass}>Prénom</label>
          <input
            id="first_name"
            className={champClass}
            value={form.first_name}
            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="last_name" className={labelClass}>Nom</label>
          <input
            id="last_name"
            className={champClass}
            value={form.last_name}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-4">
        <div>
          <label className={labelClass}>Téléphone</label>
          <PhoneField
            value={form.telephone}
            onChange={(tel) => setForm({ ...form, telephone: tel })}
          />
        </div>
        <div>
          <label className={labelClass}>WhatsApp</label>
          <PhoneField
            value={form.whatsapp}
            onChange={(tel) => setForm({ ...form, whatsapp: tel })}
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="ville" className={labelClass}>Ville</label>
        <input
          id="ville"
          className={champClass}
          value={form.ville}
          onChange={(e) => setForm({ ...form, ville: e.target.value })}
          placeholder="Dakar"
        />
      </div>

      <div className="mt-4">
        <label htmlFor="bio" className={labelClass}>Bio</label>
        <textarea
          id="bio"
          rows={3}
          className={champClass}
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          placeholder="Présentez-vous à vos clients potentiels..."
        />
      </div>

      {/* Identifiants de connexion : volontairement en lecture seule */}
      <div className="mt-6 pt-6 border-t border-border">
        <div className="flex items-start gap-2 text-sm text-muted mb-3">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>
            L'email et le nom d'utilisateur identifient votre connexion. Pour les
            modifier, contactez le support : un changement sans vérification
            pourrait vous verrouiller définitivement.
          </span>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="email" className={labelClass}>Email</label>
            <input
              id="email"
              className={`${champClass} bg-surface text-muted cursor-not-allowed`}
              value={user.email}
              disabled
            />
          </div>
          <div>
            <label htmlFor="username" className={labelClass}>Nom d'utilisateur</label>
            <input
              id="username"
              className={`${champClass} bg-surface text-muted cursor-not-allowed`}
              value={user.username}
              disabled
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={updateProfil.isPending}
        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white rounded-full text-sm font-medium transition-all"
      >
        <Save size={16} />
        {updateProfil.isPending ? "Enregistrement..." : "Enregistrer les modifications"}
      </button>
    </form>
  );
}

function MotDePasseForm() {
  const changerMotDePasse = useChangePassword();
  const [form, setForm] = useState({
    old_password: "",
    new_password: "",
    confirmation: "",
  });
  const [erreurLocale, setErreurLocale] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErreurLocale("");
    if (form.new_password !== form.confirmation) {
      setErreurLocale(
        "La confirmation ne correspond pas au nouveau mot de passe."
      );
      return;
    }
    changerMotDePasse.mutate({
      old_password: form.old_password,
      new_password: form.new_password,
    });
  };

  return (
    <form onSubmit={handleSubmit} className={carteClass}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <Lock size={20} className="text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Mot de passe</h2>
          <p className="text-sm text-secondary">
            8 caractères minimum, ni trop courant ni trop prévisible.
          </p>
        </div>
      </div>

      {erreurLocale && (
        <div role="alert" className={erreurBox}>
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{erreurLocale}</span>
        </div>
      )}
      {changerMotDePasse.isError && (
        <div role="alert" className={erreurBox}>
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{extractApiError(changerMotDePasse.error)}</span>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label htmlFor="old_password" className={labelClass}>
            Mot de passe actuel
          </label>
          <input
            id="old_password"
            type="password"
            autoComplete="current-password"
            className={champClass}
            value={form.old_password}
            onChange={(e) => setForm({ ...form, old_password: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="new_password" className={labelClass}>
            Nouveau mot de passe
          </label>
          <input
            id="new_password"
            type="password"
            autoComplete="new-password"
            className={champClass}
            value={form.new_password}
            onChange={(e) => setForm({ ...form, new_password: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="confirmation" className={labelClass}>
            Confirmer le nouveau mot de passe
          </label>
          <input
            id="confirmation"
            type="password"
            autoComplete="new-password"
            className={champClass}
            value={form.confirmation}
            onChange={(e) => setForm({ ...form, confirmation: e.target.value })}
          />
        </div>
      </div>

      <div className="flex items-start gap-2 text-sm text-muted mt-4">
        <Info size={14} className="mt-0.5 shrink-0" />
        <span>
          Après validation, vous êtes déconnecté automatiquement :
          reconnectez-vous avec le nouveau mot de passe.
        </span>
      </div>

      <button
        type="submit"
        disabled={changerMotDePasse.isPending}
        className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white rounded-full text-sm font-medium transition-all"
      >
        <Lock size={16} />
        {changerMotDePasse.isPending ? "Modification..." : "Changer le mot de passe"}
      </button>
    </form>
  );
}

export default function ProfilPage() {
  const router = useRouter();
  const { user, isAuthenticated, hydrated, bootReady } = useAuthStore();

  const pret = hydrated && bootReady && isAuthenticated;

  useEffect(() => {
    if (hydrated && bootReady && !isAuthenticated) {
      router.replace("/");
    }
  }, [hydrated, bootReady, isAuthenticated, router]);

  // Spinner, jamais d'EmptyState : tant que le boot n'est pas confirmé,
  // on ne peut pas conclure que l'utilisateur n'est pas connecté.
  if (!pret || !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div
          className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
          aria-label="Chargement"
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen pt-24 pb-16">
      <div className="max-w-3xl mx-auto px-6">
        <header className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            Mon profil
          </h1>
          <p className="text-secondary mt-1">
            Gérez vos informations personnelles et votre mot de passe.
          </p>
          {user.est_agent && (
            <span className="inline-block mt-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
              Agent immobilier
            </span>
          )}
        </header>

        <div className="space-y-6">
          <ProfilInfosForm user={user} />
          <MotDePasseForm />
        </div>
      </div>
    </main>
  );
}