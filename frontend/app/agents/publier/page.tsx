"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { 
  Upload, MapPin, ArrowLeft, AlertCircle, Link2, Loader2 
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { useCreerBien } from "@/hooks/use-biens";
import { useLocalisations } from "@/hooks/use-localisations";
import { urlVisiteValide, urlVideoValide } from "@/lib/urls-securisees";
export default function PublierPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAgent = useAuthStore((s) => s.isAgent);
  const hydrated = useAuthStore((s) => s.hydrated);
  const { setRegisterModalOpen, setRegisterAsAgent } = useUIStore();
  const creer = useCreerBien();
  const { data: localisations = [] } = useLocalisations();

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previews, setPreviews] = useState<string[]>([]);

  const [form, setForm] = useState({
    titre: "",
    description: "",
    type_bien: "appartement",
    type_transaction: "vente",
    prix: "",
    surface: "",
    chambres: "",
    salles_de_bain: "",
    localisation: "",
    equipements: [] as string[],
    images: [] as File[],
    url_visite_virtuelle: "",
    video_url: "",
  });

  // ─── GUARD ───
  useEffect(() => {
    if (!hydrated) return; 
    if (!isAuthenticated) {
      setRegisterAsAgent(true);
      setRegisterModalOpen(true);
      router.replace("/");
    } else if (!isAgent) {
      router.replace("/biens");
    }
  }, [hydrated ,isAuthenticated, isAgent, router, setRegisterModalOpen, setRegisterAsAgent]);
   
  if (!hydrated) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center pt-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </main>
    );
  }

  if (!isAuthenticated || !isAgent) {
    return null;
  }

  const equipementsList = [
    "Climatisation", "Parking", "Gardien", "Terrasse", "Jardin",
    "Piscine", "Cuisine équipée", "Meublé", "Ascenseur", "Forage"
  ];

  const toggleEquipement = (eq: string) => {
    setForm(prev => ({
      ...prev,
      equipements: prev.equipements.includes(eq)
        ? prev.equipements.filter(e => e !== eq)
        : [...prev.equipements, eq]
    }));
  };

  const validation = useMemo(() => {
    const errs: Record<string, string> = {};
    if (form.titre.trim().length < 5) errs.titre = "Minimum 5 caractères";
    if (form.description.trim().length < 20) errs.description = "Minimum 20 caractères";
    if (!form.prix || Number(form.prix) <= 0) errs.prix = "Prix requis";
    if (!form.localisation) errs.localisation = "Localisation requise";
    if (!form.surface || Number(form.surface) <= 0) errs.surface = "Surface requise";
    if (form.video_url && !urlVideoValide(form.video_url))
      errs.video_url = "Seules les URL YouTube sont acceptées (https)";
    if (form.url_visite_virtuelle && !urlVisiteValide(form.url_visite_virtuelle))
  errs.url_visite_virtuelle = "Domaine non autorisé (Matterport ou YouTube, https)";
    
    return errs;
  }, [form]);

  const step1Valid = !validation.titre && !validation.description && !validation.prix;
  const step2Valid = !validation.localisation && !validation.surface
  && !validation.video_url && !validation.url_visite_virtuelle;
  const canGoNext = (step === 1 && step1Valid) || (step === 2 && step2Valid);

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();        // ⬅️ Bloque tout submit accidentel
    e.stopPropagation();       // ⬅️ Double sécurité
    if (!canGoNext) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setStep(s => s + 1);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setStep(s => Math.max(1, s - 1));
  };

 const TAILLE_MAX = 5 * 1024 * 1024;

const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
  const files = Array.from(e.target.files || []);
  const valides = files.filter(
    (f) => /^image\/(jpeg|png)$/.test(f.type) && f.size <= TAILLE_MAX
  );
  const rejetes = files.length - valides.length;

  setForm((prev) => ({ ...prev, images: [...prev.images, ...valides].slice(0, 10) }));
  setPreviews((prev) => {
    const total = [...prev, ...valides.map((f) => URL.createObjectURL(f))];
    total.slice(10).forEach((u) => URL.revokeObjectURL(u)); // libère les excédents
    return total.slice(0, 10);
  });

  if (rejetes > 0) {
    alert(`${rejetes} fichier(s) ignoré(s) : JPG ou PNG uniquement, 5 Mo max.`);
  }
  e.target.value = "";  // ← permet de re-sélectionner le même fichier
};

const removeImage = (index: number) => {
  setForm(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  setPreviews(prev => {
    URL.revokeObjectURL(prev[index]); // libère la mémoire
    return prev.filter((_, i) => i !== index);
  });
};

  // ⬅️ SUBMIT : vérifie qu'on est bien à l'étape 3
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (step !== 3) {
      console.warn("Submit bloqué : pas à l'étape 3");
      return;
    }

    if (!step1Valid || !step2Valid) {
      setErrors(validation);
      if (!step1Valid) setStep(1);
      else setStep(2);
      return;
    }

    creer.mutate(
      {
        titre: form.titre,
        description: form.description,
        type_transaction: form.type_transaction,
        type_bien: form.type_bien,
        prix: Number(form.prix),
        surface: Number(form.surface),
        chambres: Number(form.chambres) || 0,
        salles_de_bain: Number(form.salles_de_bain) || 0,
        localisation: Number(form.localisation),
        status: "disponible",
        images: form.images,
        url_visite_virtuelle: form.url_visite_virtuelle || null,
        video_url: form.video_url || null,
      },
      {
        onSuccess: (data) => {
          router.push(`/biens/${data.id}`);
        },
      }
    );
  };

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: "" }));
  };
  


  
  return (
    <main className="min-h-screen bg-surface pb-20">
      {/* Header */}
      <section className="bg-white border-b border-border">
        <div className="max-w-3xl mx-auto px-6 py-8">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary transition-colors mb-4">
            <ArrowLeft size={16} /> Retour au dashboard
          </Link>
          <h1 className="text-3xl font-bold text-foreground mb-2">Publier un bien</h1>
          <p className="text-secondary">Mettez votre propriété en ligne et trouvez rapidement un acheteur.</p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-6 py-6">
        {/* Steps */}
        <div className="flex items-center gap-2 mb-8">
          {[
            { num: 1, label: "Infos", valid: step1Valid },
            { num: 2, label: "Détails", valid: step2Valid },
            { num: 3, label: "Photos", valid: true }
          ].map((s, i) => (
            <div key={s.num} className="flex items-center gap-2 flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                step >= s.num 
                  ? s.valid ? "bg-primary text-white" : "bg-amber-500 text-white"
                  : "bg-surface text-muted border border-border"
              }`}>
                {s.valid ? s.num : "!"}
              </div>
              <span className={`hidden sm:block text-xs ${step >= s.num ? "text-primary font-medium" : "text-muted"}`}>
                {s.label}
              </span>
              {i < 2 && (
                <div className={`h-1 flex-1 rounded-full ${step > s.num ? (s.valid ? "bg-primary" : "bg-amber-500") : "bg-border"}`} />
              )}
            </div>
          ))}
        </div>

        {/* ⬅️ FORMULAIRE avec onKeyDown global qui bloque Enter sauf étape 3 */}
        <form 
          onSubmit={handleSubmit} 
          onKeyDown={(e) => {
            if (e.key === "Enter" && step !== 3) {
              e.preventDefault();
            }
          }}
          className="bg-white rounded-2xl p-8 border border-border"
        >
          <AnimatePresence mode="wait">
            {/* ═══════ ÉTAPE 1 ═══════ */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-lg font-semibold text-foreground mb-6">Informations de base</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Titre <span className="text-accent-red">*</span></label>
                    <input
                      type="text"
                      value={form.titre}
                      onChange={e => updateField("titre", e.target.value)}
                      className={`w-full px-4 py-3 bg-surface rounded-xl border ${errors.titre || validation.titre ? "border-accent-red" : "border-border"} focus:outline-none focus:border-primary text-sm`}
                      placeholder="Ex: Villa moderne 4 chambres - Médina"
                    />
                    {(errors.titre || validation.titre) && (
                      <p className="text-accent-red text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} /> {errors.titre || validation.titre}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Description <span className="text-accent-red">*</span></label>
                    <textarea
                      rows={4}
                      value={form.description}
                      onChange={e => updateField("description", e.target.value)}
                      className={`w-full px-4 py-3 bg-surface rounded-xl border ${errors.description || validation.description ? "border-accent-red" : "border-border"} focus:outline-none focus:border-primary text-sm resize-none`}
                      placeholder="Décrivez votre bien en détail..."
                    />
                    {(errors.description || validation.description) && (
                      <p className="text-accent-red text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} /> {errors.description || validation.description}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Type de transaction <span className="text-accent-red">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { value: "vente", label: "À vendre" },
                        { value: "location", label: "À louer" },
                      ].map(opt => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateField("type_transaction", opt.value)}
                          className={`px-4 py-3 rounded-xl text-sm font-medium border transition-all ${
                            form.type_transaction === opt.value
                              ? "bg-primary text-white border-primary"
                              : "bg-surface text-secondary border-border hover:border-primary"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Type</label>
                      <select
                        value={form.type_bien}
                        onChange={e => setForm({...form, type_bien: e.target.value})}
                        className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm appearance-none"
                      >
                        <option value="appartement">Appartement</option>
                        <option value="villa">Villa</option>
                        <option value="terrain">Terrain</option>
                        <option value="bureau">Bureau</option>
                        <option value="maison">Maison</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        {form.type_transaction === "location" ? "Loyer mensuel (FCFA)" : "Prix (FCFA)"} <span className="text-accent-red">*</span>
                        </label>
                      <input
                        type="number"
                        min="0"
                        value={form.prix}
                        onChange={e => updateField("prix", e.target.value)}
                        className={`w-full px-4 py-3 bg-surface rounded-xl border ${errors.prix || validation.prix ? "border-accent-red" : "border-border"} focus:outline-none focus:border-primary text-sm`}
                        placeholder="45000000"
                      />
                      {(errors.prix || validation.prix) && (
                        <p className="text-accent-red text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} /> {errors.prix || validation.prix}</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ═══════ ÉTAPE 2 ═══════ */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-lg font-semibold text-foreground mb-6">Caractéristiques</h2>
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Surface (m²) <span className="text-accent-red">*</span></label>
                      <input
                        type="number"
                        min="0"
                        value={form.surface}
                        onChange={e => updateField("surface", e.target.value)}
                        className={`w-full px-4 py-3 bg-surface rounded-xl border ${errors.surface || validation.surface ? "border-accent-red" : "border-border"} focus:outline-none focus:border-primary text-sm`}
                        placeholder="200"
                      />
                      {(errors.surface || validation.surface) && (
                        <p className="text-accent-red text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} /> {errors.surface || validation.surface}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Chambres</label>
                      <input
                        type="number"
                        min="0"
                        value={form.chambres}
                        onChange={e => setForm({...form, chambres: e.target.value})}
                        className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                        placeholder="4"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Salles de bain</label>
                      <input
                        type="number"
                        min="0"
                        value={form.salles_de_bain}
                        onChange={e => setForm({...form, salles_de_bain: e.target.value})}
                        className="w-full px-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                        placeholder="3"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Localisation <span className="text-accent-red">*</span></label>
                    <select
                      value={form.localisation}
                      onChange={e => updateField("localisation", e.target.value)}
                      className={`w-full px-4 py-3 bg-surface rounded-xl border ${errors.localisation || validation.localisation ? "border-accent-red" : "border-border"} focus:outline-none focus:border-primary text-sm appearance-none`}
                    >
                      <option value="">Sélectionner une localisation</option>
                      {localisations.map((loc: any) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.quartier ? `${loc.quartier}, ` : ""}{loc.ville}
                        </option>
                      ))}
                    </select>
                    {(errors.localisation || validation.localisation) && (
                      <p className="text-accent-red text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} /> {errors.localisation || validation.localisation}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-3">Équipements</label>
                    <div className="flex flex-wrap gap-2">
                      {equipementsList.map(eq => (
                        <button
                          key={eq}
                          type="button"
                          onClick={() => toggleEquipement(eq)}
                          className={`px-4 py-2 rounded-full text-sm border transition-all ${
                            form.equipements.includes(eq)
                              ? "bg-primary text-white border-primary"
                              : "bg-surface text-secondary border-border hover:border-primary"
                          }`}
                        >
                          {eq}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                   <div className="mt-4">
                    <label className="block text-sm font-medium text-foreground mb-1">
                      Lien vidéo (Lien YouTube uniquement) <span className="text-muted-foreground font-normal">(optionnel)</span>
                    </label>
                    <div className="relative">
                      <Link2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <input
                        type="url"
                        value={form.video_url}
                        onChange={e => setForm({...form, video_url: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                        placeholder="https://youtube.com/watch?v=... ou https://tiktok.com/..."
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">
                      Lien visite virtuelle <span className="text-muted-foreground font-normal">(optionnel)</span>
                    </label>
                    <div className="relative">
                      <Link2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <input
                        type="url"
                        value={form.url_visite_virtuelle}
                        onChange={e => setForm({...form, url_visite_virtuelle: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 bg-surface rounded-xl border border-border focus:outline-none focus:border-primary text-sm"
                        placeholder="https://my.matterport.com/show/?m=..."
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ═══════ ÉTAPE 3 ═══════ */}
           {step === 3 && (
  <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
    <h2 className="text-lg font-semibold text-foreground mb-2">Photos du bien</h2>
    <p className="text-sm text-muted mb-6">
      La première image sera la photo principale. Ajoutez jusqu'à 10 photos.
    </p>

    {/* Grille de previews */}
    {previews.length > 0 && (
      <div className="grid grid-cols-3 gap-3 mb-4">
        {previews.map((src, i) => (
          <div key={src} className="relative group aspect-video">
            <Image src={src} alt={`Photo ${i + 1}`} fill className="object-cover rounded-xl" />
            {i === 0 && (
              <span className="absolute top-2 left-2 bg-primary text-white text-xs px-2 py-0.5 rounded-full">
                Principale
              </span>
            )}
            <button
              type="button"
              onClick={() => removeImage(i)}
              className="absolute top-2 right-2 w-6 h-6 bg-black/60 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    )}

    {/* Zone d'upload */}
    {previews.length < 10 && (
      <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center hover:border-primary transition-colors cursor-pointer relative">
        <input
          type="file"
          accept="image/*"
          multiple                      
          onChange={handleFiles}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div className="text-muted-foreground py-4">
          <Upload size={40} className="mx-auto mb-3" />
          <p className="text-foreground font-medium mb-1">
            {previews.length === 0 ? "Ajoutez vos photos" : `Ajouter d'autres photos (${previews.length}/10)`}
          </p>
          <p className="text-sm">JPG, PNG — Max 5 Mo par image</p>
        </div>
      </div>
    )}
  </motion.div>
)}
          </AnimatePresence>

          {/* ═══════ NAVIGATION ═══════ */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
            {/* ⬅️ BOUTON PRÉCÉDENT : type="button" obligatoire */}
            <button
              type="button"
              onClick={handlePrev}
              disabled={step === 1}
              className="px-6 py-2.5 text-secondary hover:text-foreground disabled:opacity-30 transition-colors"
            >
              Précédent
            </button>

            {step < 3 ? (
              /* ⬅️ BOUTON SUIVANT : type="button" + preventDefault dans le handler */
              <button
                type="button"
                onClick={handleNext}
                disabled={!canGoNext}
                className="px-6 py-2.5 bg-primary text-white rounded-full font-medium hover:bg-primary-hover transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Suivant
              </button>
            ) : (
              /* ⬅️ SEUL CE BOUTON DOIT SUBMIT */
              <button
                type="submit"
                disabled={creer.isPending}
                className="px-8 py-2.5 bg-primary text-white rounded-full font-medium hover:bg-primary-hover transition-all disabled:opacity-40 flex items-center gap-2"
              >
                {creer.isPending && <Loader2 size={16} className="animate-spin" />}
                {creer.isPending ? "Publication..." : "Publier mon bien"}
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}