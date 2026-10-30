"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Eye, EyeOff, Loader2, User, Briefcase , AlertTriangle, LogIn} from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import { useLogin, useRegister } from "@/hooks/use-auth";
import { extractApiError } from "@/lib/api-errors";



export default function AuthModal() {
   const { loginModalOpen, registerModalOpen, setLoginModalOpen, setRegisterModalOpen, registerAsAgent, setRegisterAsAgent } = useUIStore();
  const isOpen = loginModalOpen || registerModalOpen;
  const isRegister = registerModalOpen;
  
  const [showPassword, setShowPassword] = useState(false);
  const [estAgent, setEstAgent] = useState(false); 
  
  
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    telephone: "",
  });

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  
  const erreur = registerMutation.error ?? loginMutation.error;

  const close = () => {
    loginMutation.reset();      
    registerMutation.reset()
    setLoginModalOpen(false);
    setRegisterModalOpen(false);
  };

  const switchMode = () => {
    loginMutation.reset();      
    registerMutation.reset()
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
      setRegisterAsAgent(false); // reset le flag
    }
  }, [registerModalOpen, registerAsAgent, setRegisterAsAgent]);


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister) {
      registerMutation.mutate(
        { ...formData, est_agent: estAgent }, // ⬅️ ENVOIE est_agent
        {
          onSuccess: () => close(),
        }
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
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={close}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={close}
              className="absolute top-4 right-4 text-muted hover:text-foreground transition-colors"
            >
              <X size={20} />
            </button>

            <h2 className="text-2xl font-bold text-foreground mb-2">
              {isRegister ? "Créer un compte" : "Connexion"}
            </h2>
            <p className="text-secondary text-sm mb-6">
              {isRegister 
                ? "Rejoignez Wuro Am pour trouver ou publier des biens."
                : "Connectez-vous pour accéder à votre compte."}
            </p>

            {/* ⬅️ CHOIX CLIENT / AGENT (inscription uniquement) */}
            {isRegister && (
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => setEstAgent(false)}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                    !estAgent
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-secondary hover:border-primary/50"
                  }`}
                >
                  <User size={18} />
                  Je cherche un bien
                </button>
                <button
                  type="button"
                  onClick={() => setEstAgent(true)}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                    estAgent
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-secondary hover:border-primary/50"
                  }`}
                >
                  <Briefcase size={18} />
                  Je suis agent
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Nom d'utilisateur</label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  autoComplete="username"
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                  placeholder="votre_nom"
                />
              </div>

              {isRegister && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Prénom</label>
                      <input
                        type="text"
                        value={formData.first_name}
                        autoComplete="given-name"
                        onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                        className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Nom</label>
                      <input
                        type="text"
                        value={formData.last_name}
                        autoComplete="family-name"
                        onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                        className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      autoComplete="email"
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                      placeholder="vous@exemple.sn"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Téléphone</label>
                    <input
                      type="tel"
                      value={formData.telephone}
                      autoComplete="tel"
                      onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                      className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                      placeholder="+221 77 000 00 00"
                    />
                  </div>
                </>
              )}

              <div className="relative">
                <label className="block text-sm font-medium text-foreground mb-1">Mot de passe</label>
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-8 text-muted"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
                
                {erreur && (
                <p
                  role="alert"
                  className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
                >
                  {extractApiError(erreur)}
                </p>
              )}
              <button
                type="submit"
                disabled={loginMutation.isPending || registerMutation.isPending}
                className="w-full py-3 bg-primary hover:bg-primary-hover text-white rounded-xl font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {(loginMutation.isPending || registerMutation.isPending) && (
                  <Loader2 size={18} className="animate-spin" />
                )}
                {isRegister ? "S'inscrire" : "Se connecter"}
              </button>
            </form>

            <p className="text-center text-sm text-secondary mt-6">
              {isRegister ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
              <button
                onClick={switchMode}
                className="text-primary font-medium hover:underline"
              >
                {isRegister ? "Se connecter" : "S'inscrire"}
              </button>
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}