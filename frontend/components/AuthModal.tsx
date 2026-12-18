"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
  X, Eye, EyeOff, Loader2, User, Briefcase, AlertTriangle, Check,
  Home, Mail, Lock, ShieldCheck, ArrowRight,
} from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import { useLogin, useRegister } from "@/hooks/use-auth";
import { extractApiError } from "@/lib/api-errors";
import PhoneField from "@/components/PhoneField";
import { isValidPhoneNumber } from "react-phone-number-input";
/* Entrée en cascade des éléments */
const cascade: Variants = {
  cache: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};

const element: Variants = {
  cache: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

/* Style commun des champs (icône à gauche + anneau de focus lumineux) */
const champClasse =
  "w-full rounded-xl border border-border bg-surface py-3 pl-11 pr-4 text-sm text-foreground placeholder:text-muted/70 transition-all focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10";

export default function AuthModal() {
  const {
    loginModalOpen, registerModalOpen,
    setLoginModalOpen, setRegisterModalOpen,
    registerAsAgent, setRegisterAsAgent,
  } = useUIStore();
  const isOpen = loginModalOpen || registerModalOpen;
  const isRegister = registerModalOpen;
  const [erreurTel, setErreurTel] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [estAgent, setEstAgent] = useState(false);

  const [formData, setFormData] = useState({
    username: "", email: "", password: "",
    first_name: "", last_name: "", telephone: "",
  });

  const loginMutation = useLogin();
  const registerMutation = useRegister();

  const erreur = registerMutation.error ?? loginMutation.error;
  const enCours = loginMutation.isPending || registerMutation.isPending;

  const close = () => {
    loginMutation.reset();
    registerMutation.reset();
    setLoginModalOpen(false);
    setRegisterModalOpen(false);
    setErreurTel(false);
  };

  const switchMode = () => {
    loginMutation.reset();
    registerMutation.reset();
    if (isRegister) {
      setRegisterModalOpen(false);
      setLoginModalOpen(true);
    } else {
      setLoginModalOpen(false);
      setRegisterModalOpen(true);
    }
  };

  useEffect(() => {
    if (registerModalOpen && registerAsAgent) {
      setEstAgent(true);
      setRegisterAsAgent(false);
    }
  }, [registerModalOpen, registerAsAgent, setRegisterAsAgent]);

  /* Fermeture au clavier */
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  /* Jauge de force du mot de passe (inscription) */
  const forceMdp = isRegister
    ? [
        formData.password.length >= 8,
        /[a-z]/.test(formData.password) && /[A-Z]/.test(formData.password),
        /\d/.test(formData.password),
        /[^A-Za-z0-9]/.test(formData.password),
      ].filter(Boolean).length
    : 0;
  const forceLibelles = ["Trop court", "Faible", "Moyen", "Bon", "Excellent"];
  const forceCouleurs = ["bg-red-400", "bg-orange-400", "bg-amber-400", "bg-emerald-400"];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.telephone && !isValidPhoneNumber(formData.telephone)) {
      setErreurTel(true);
      return;
    }
    setErreurTel(false);
    if (isRegister) {
      registerMutation.mutate(
        { ...formData, est_agent: estAgent },
        { onSuccess: () => close() }
      );
    } else {
      loginMutation.mutate(
        { username: formData.username, password: formData.password },
        { onSuccess: () => close() }
      );
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
          onClick={close}
        >
          {/* Coquille : halo + anneau rotatif + contenu */}
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl"
          >
            {/* Halo ambiant qui « respire » */}
            <motion.div
              aria-hidden
              animate={{ opacity: [0.4, 0.7, 0.4] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -inset-8 rounded-[3rem] bg-primary/25 blur-3xl"
            />

            {/* Anneau lumineux rotatif */}
            <div aria-hidden className="bordure-lumineuse rounded-3xl" />

            {/* Contenu */}
            <motion.div
              variants={cascade}
              initial="cache"
              animate="visible"
              className="relative m-[2px] max-h-[85vh] overflow-y-auto rounded-[22px] bg-white p-8 shadow-2xl"
            >
              <button
                onClick={close}
                aria-label="Fermer"
                className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground"
              >
                <X size={18} />
              </button>

              {/* En-tête */}
              <motion.div variants={element} className="mb-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-hover shadow-lg shadow-primary/40">
                  <Home size={26} className="text-white" />
                </div>
                <h2 className="text-2xl font-bold text-foreground">
                  {isRegister ? "Créer un compte" : "Bon retour !"}
                </h2>
                <p className="mt-1 text-sm text-secondary">
                  {isRegister
                    ? "Rejoignez Wuro Am pour trouver ou publier des biens."
                    : "Connectez-vous pour accéder à votre compte."}
                </p>
              </motion.div>

              {/* ⬅️ CHOIX CLIENT / AGENT (inscription uniquement) */}
              {isRegister && (
                <motion.div variants={element} className="mb-6 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setEstAgent(false)}
                    className={`group relative flex flex-col items-center gap-2 rounded-2xl border-2 py-4 transition-all ${
                      !estAgent
                        ? "border-primary bg-primary/5 shadow-lg shadow-primary/20"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    {!estAgent && (
                      <motion.span
                        layoutId="badge-role"
                        className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white"
                      >
                        <Check size={11} strokeWidth={3} />
                      </motion.span>
                    )}
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                        !estAgent ? "bg-primary text-white" : "bg-surface text-secondary group-hover:text-primary"
                      }`}
                    >
                      <User size={19} />
                    </span>
                    <span className={`text-sm font-medium ${!estAgent ? "text-foreground" : "text-secondary"}`}>
                      Je cherche un bien
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEstAgent(true)}
                    className={`group relative flex flex-col items-center gap-2 rounded-2xl border-2 py-4 transition-all ${
                      estAgent
                        ? "border-primary bg-primary/5 shadow-lg shadow-primary/20"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    {estAgent && (
                      <motion.span
                        layoutId="badge-role"
                        className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white"
                      >
                        <Check size={11} strokeWidth={3} />
                      </motion.span>
                    )}
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                        estAgent ? "bg-primary text-white" : "bg-surface text-secondary group-hover:text-primary"
                      }`}
                    >
                      <Briefcase size={19} />
                    </span>
                    <span className={`text-sm font-medium ${estAgent ? "text-foreground" : "text-secondary"}`}>
                      Je suis agent
                    </span>
                  </button>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <motion.div variants={element}>
                  <label htmlFor="auth-username" className="mb-1.5 block text-sm font-medium text-foreground">
                    Nom d&apos;utilisateur
                  </label>
                  <div className="relative">
                    <User size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      id="auth-username"
                      type="text"
                      required
                      value={formData.username}
                      autoComplete="username"
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className={champClasse}
                      placeholder="username"
                    />
                  </div>
                </motion.div>

                {isRegister && (
                  <>
                    <motion.div variants={element} className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="auth-prenom" className="mb-1.5 block text-sm font-medium text-foreground">Prénom</label>
                        <div className="relative">
                          <User size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                          <input
                            id="auth-prenom"
                            type="text"
                            value={formData.first_name}
                            autoComplete="given-name"
                            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                            className={champClasse}
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="auth-nom" className="mb-1.5 block text-sm font-medium text-foreground">Nom</label>
                        <div className="relative">
                          <User size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                          <input
                            id="auth-nom"
                            type="text"
                            value={formData.last_name}
                            autoComplete="family-name"
                            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                            className={champClasse}
                          />
                        </div>
                      </div>
                    </motion.div>

                    <motion.div variants={element}>
                      <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-foreground">Email</label>
                      <div className="relative">
                        <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                          id="auth-email"
                          type="email"
                          required
                          value={formData.email}
                          autoComplete="email"
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className={champClasse}
                          placeholder="vous@exemple.sn"
                        />
                      </div>
                    </motion.div>

                                    <motion.div variants={element}>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    Téléphone
                  </label>
                  <PhoneField
                    value={formData.telephone}
                    onChange={(tel) => {
                      setFormData({ ...formData, telephone: tel });
                      if (erreurTel) setErreurTel(false);
                    }}
                  />
                  {erreurTel && (
                    <p className="mt-1 text-xs text-accent-red">
                      Numéro de téléphone invalide (ex. : +221 77 000 00 00).
                    </p>
                  )}
                </motion.div>
                  </>
                )}

                <motion.div variants={element}>
                  <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium text-foreground">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <Lock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className={`${champClasse} pr-11`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-foreground"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  {/* Jauge de force */}
                  {isRegister && formData.password.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <div className="flex gap-1.5">
                        {[0, 1, 2, 3].map((i) => (
                          <span
                            key={i}
                            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                              i < forceMdp ? forceCouleurs[forceMdp - 1] : "bg-border"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-muted">Force : {forceLibelles[forceMdp]}</p>
                    </div>
                  )}
                </motion.div>

                {erreur && (
                  <motion.div variants={element} role="alert">
                    <motion.p
                      key={extractApiError(erreur)}
                      initial={{ x: 0 }}
                      animate={{ x: [0, -8, 8, -5, 5, 0] }}
                      transition={{ duration: 0.4 }}
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                      <span>{extractApiError(erreur)}</span>
                    </motion.p>
                  </motion.div>
                )}

                <motion.div variants={element}>
                  <button
                    type="submit"
                    disabled={enCours}
                    className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-primary to-primary-hover py-3.5 font-medium text-white shadow-lg shadow-primary/40 transition-all hover:shadow-xl hover:shadow-primary/50 disabled:opacity-60"
                  >
                    {/* Balayage lumineux au survol */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                    />
                    <span className="relative flex items-center justify-center gap-2">
                      {enCours && <Loader2 size={18} className="animate-spin" />}
                      {isRegister ? "Créer mon compte" : "Se connecter"}
                      {!enCours && <ArrowRight size={16} />}
                    </span>
                  </button>
                </motion.div>
              </form>

              <motion.p variants={element} className="mt-6 text-center text-sm text-secondary">
                {isRegister ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
                <button
                  type="button"
                  onClick={switchMode}
                  className="font-semibold text-primary hover:underline"
                >
                  {isRegister ? "Se connecter" : "S'inscrire"}
                </button>
              </motion.p>

              <motion.div
                variants={element}
                className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted"
              >
                <ShieldCheck size={14} className="text-emerald-500" />
                Connexion sécurisée — vos données restent confidentielles
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}