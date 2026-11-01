"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Menu, X, Home, Building2, Tag, Phone, Scale,
  User, LogOut, Heart, PlusCircle, LayoutDashboard , MapPin, Bell
} from "lucide-react";
import { useFavorisCount } from "@/hooks/use-favoris";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { useLogout } from "@/hooks/use-auth";
import Logo from "@/components/Logo";
import { DeviseSelect } from "./DeviseSelect";
import { useCompareStore } from "@/stores/compare-store";
import { ComparateurBadge } from "./ComparateurBadge";
import { useAlertes } from "@/hooks/use-alertes";

const navLinks = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/biens?type_transaction=vente", label: "Acheter", icon: Building2 },
  { href: "/biens?type_transaction=location", label: "Louer", icon: Building2 },
  { href: "/agents/publier", label: "Vendre", icon: Tag },
  { href: "/quartiers", label: "Quartiers", icon: MapPin },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAgentModal, setShowAgentModal] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isAuthenticated, isAgent } = useAuthStore();
  const { setLoginModalOpen, setRegisterModalOpen, setRegisterAsAgent } = useUIStore();
  const compareCount = useCompareStore((s) => s.ids.length);
  const logout = useLogout(); {/* Actions desktop */}
  const favorisCount = useFavorisCount();
  const { data: alertes } = useAlertes({ enabled: isAuthenticated });
   const alertesActives = alertes?.filter((a) => a.active).length ?? 0;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";

    const [hrefPath, hrefQuery] = href.split("?");

    if (hrefQuery) {
      if (pathname !== hrefPath) return false;
      
      const expected = new URLSearchParams(hrefQuery);
      return Array.from(expected.entries()).every(
        ([k, v]) => searchParams.get(k) === v
      );
    }

    if (hrefPath === "/agents/publier") {
      return pathname === hrefPath;
    }

    if (hrefPath === "/biens") {
      return pathname === hrefPath && !searchParams.toString();
    }

    return pathname === hrefPath;
  };

  const handlePublier = () => {
    if (!isAuthenticated) {
      setRegisterAsAgent(true);
      setRegisterModalOpen(true);
    } else if (!isAgent) {
      setShowAgentModal(true);
    } else {
      router.push("/agents/publier");
    }
  };

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled || pathname !== "/" 
          ? "glass border-b border-border shadow-sm bg-white/90 backdrop-blur-xl" 
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center">
          <Logo size="sm" />
        </Link>

        {/* Desktop */}
        <div className="hidden xl:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                isActive(link.href) 
                  ? "text-primary bg-primary/10" 
                  : "text-secondary hover:text-foreground hover:bg-surface"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Actions desktop */}
        <div className="hidden xl:flex items-center gap-3">
            <DeviseSelect />
            
            <ComparateurBadge />
          {isAuthenticated ? (
            <>
              <Link 
                href="/favoris" 
                className="relative w-9 h-9 flex items-center justify-center rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                title="Mes favoris"
              >
                <Heart size={18} />
                {favorisCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-accent-red px-1 text-[10px] font-semibold text-white">
                    {favorisCount}
                  </span>
                )}
              </Link>
             <Link
                href="/mes-alertes"
                className="relative w-9 h-9 flex items-center justify-center rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                title="Mes alertes"
              >
                <Bell size={18} />
                {isAuthenticated && alertesActives > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white">
                    {alertesActives}
                  </span>
                )}
              </Link>
              {/* ⬅️ DASHBOARD UNIQUEMENT POUR LES AGENTS */}
              {isAgent && (
                <Link 
                  href="/dashboard" 
                  className="w-9 h-9 flex items-center justify-center rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                  title="Tableau de bord"
                >
                  <LayoutDashboard size={18} />
                </Link>
              )}

            <div className="flex items-center gap-2 pl-2 border-l border-border">
              <Link
                href="/profil"
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                title="Mon profil"
              >
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <User size={16} className="text-primary" />
                </div>
                <span className="text-sm font-medium max-w-[100px] truncate">
                  {user?.first_name || user?.username}
                </span>
              </Link>
              <button
                onClick={logout}
                className="text-muted hover:text-accent-red transition-colors ml-1"
                title="Déconnexion"
              >
                <LogOut size={16} />
              </button>
            </div>

              <button
                onClick={handlePublier}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-full text-sm font-medium transition-all shadow-lg shadow-primary/20"
              >
                <PlusCircle size={16} />
                Publier un bien
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={() => setLoginModalOpen(true)}
                className="px-4 py-2 text-sm font-medium text-secondary hover:text-foreground transition-colors"
              >
                Connexion
              </button>
              <button
                onClick={handlePublier}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-full text-sm font-medium transition-all shadow-lg shadow-primary/20"
              >
                <PlusCircle size={16} />
                Publier un bien
              </button>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button 
          className="xl:hidden w-9 h-9 flex items-center justify-center rounded-full text-foreground hover:bg-surface transition-colors" 
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

        {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 xl:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {mobileOpen && (
          <motion.div
            key="drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="xl:hidden relative z-10 bg-white border-b border-border shadow-lg overflow-hidden"
          >
            <div className="px-6 py-4 flex flex-col gap-1 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                    isActive(link.href)
                      ? "text-primary bg-primary/10 font-medium"
                      : "text-secondary hover:text-foreground hover:bg-surface"
                  }`}
                >
                  <link.icon size={18} />
                  {link.label}
                </Link>
              ))}

              <div className="px-4 py-2 flex items-center justify-between">
                <span className="text-sm text-secondary">Devise</span>
                <DeviseSelect />
              </div>

              <div className="h-px bg-border my-2" />

              <Link
                href="/favoris"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-secondary hover:text-foreground hover:bg-surface transition-colors"
              >
                <Heart size={18} />
                Mes favoris
                {favorisCount > 0 && (
                  <span className="ml-auto inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-white">
                    {favorisCount}
                  </span>
                )}
              </Link>
             {isAuthenticated && alertesActives > 0 && (
                  <span className="ml-auto inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-white">
                    {alertesActives}
                  </span>
                )}

              {compareCount > 0 && (
                <Link
                  href="/comparer"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-secondary hover:text-foreground hover:bg-surface transition-colors"
                >
                  <Scale size={18} />
                  Comparer mes biens
                  <span className="ml-auto inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-white">
                    {compareCount}
                  </span>
                </Link>
              )}

              {isAuthenticated && (
                <Link
                  href="/profil"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-secondary hover:text-foreground hover:bg-surface transition-colors"
                >
                  <User size={18} />
                  Mon profil
                </Link>
              )}

              {/* ⬅️ DASHBOARD MOBILE UNIQUEMENT POUR LES AGENTS */}
              {isAuthenticated && isAgent && (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                    pathname === "/dashboard"
                      ? "text-primary bg-primary/10 font-medium"
                      : "text-secondary hover:text-foreground hover:bg-surface"
                  }`}
                >
                  <LayoutDashboard size={18} />
                  Tableau de bord
                </Link>
              )}

              {!isAuthenticated ? (
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setLoginModalOpen(true);
                  }}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-secondary hover:text-foreground hover:bg-surface transition-colors"
                >
                  <User size={18} />
                  Connexion
                </button>
              ) : (
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-secondary hover:text-accent-red hover:bg-red-50 transition-colors"
                >
                  <LogOut size={18} />
                  Déconnexion
                </button>
              )}

             

              <div className="h-px bg-border my-2" />

              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:text-foreground hover:bg-surface transition-colors text-sm"
              >
                <Phone size={16} />
                Aide & Contact
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal "Réservé aux agents" */}
      <AnimatePresence>
        
        {showAgentModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowAgentModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 relative"
            >
              <button 
                onClick={() => setShowAgentModal(false)}
                className="absolute top-4 right-4 text-muted hover:text-foreground transition-colors"
              >
                <X size={20} />
              </button>
              <h3 className="text-lg font-bold text-foreground mb-2">
                Réservé aux agents
              </h3>
              <p className="text-sm text-secondary mb-4">
                La publication de biens est réservée aux agents immobiliers certifiés. 
                Vous pouvez créer un compte agent ou contacter notre équipe.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowAgentModal(false);
                    setRegisterAsAgent(true);
                    setRegisterModalOpen(true);
                  }}
                  className="flex-1 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-hover transition-colors"
                >
                  Devenir agent
                </button>
                <button
                  onClick={() => setShowAgentModal(false)}
                  className="flex-1 py-2.5 border border-border rounded-xl text-sm font-medium text-secondary hover:bg-surface transition-colors"
                >
                  Plus tard
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}