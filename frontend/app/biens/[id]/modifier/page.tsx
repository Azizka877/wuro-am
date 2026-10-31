"use client";

import {
  ArrowLeft,
  Save,
  ImagePlus,
  Loader2,
  X,
  Home,
} from "lucide-react";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  useBienDetail,
  useModifierBien,
} from "@/hooks/use-biens";

import { useAuthStore } from "@/stores/auth-store";

const TYPES_BIEN = [
  { value: "maison", label: "Maison" },
  { value: "appartement", label: "Appartement" },
  { value: "villa", label: "Villa" },
  { value: "terrain", label: "Terrain" },
  { value: "bureau", label: "Bureau" },
  { value: "commerce", label: "Commerce" },
];
const TRANSACTIONS = [
  { value: "vente", label: "Vente" },
  { value: "location", label: "Location" },
];

const STATUTS = [
  {
    value: "disponible",
    label: "Disponible",
  },
  {
    value: "en_negociation",
    label: "En négociation",
  },
  {
    value: "reserve",
    label: "Réservé",
  },
  {
    value: "vendu",
    label: "Vendu",
  },
  {
    value: "loue",
    label: "Loué",
  },
];

export default function ModifierBienPage() {
  const params = useParams();
  const router = useRouter();

  const id = Number(params.id);

  const { isAuthenticated, isAgent, hydrated } =
    useAuthStore();

  const {
    data: bien,
    isLoading,
    isError,
  } = useBienDetail(id);

  const modifierBien = useModifierBien();

  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [typeBien, setTypeBien] = useState("");
  const [typeTransaction, setTypeTransaction] = useState("");
  const [prix, setPrix] = useState("");
  const [surface, setSurface] = useState("");
  const [chambres, setChambres] = useState("");
  const [sallesDeBain, setSallesDeBain] =
    useState("");
  const [localisation, setLocalisation] =
    useState("");
  const [status, setStatus] =
    useState("disponible");

  const [urlVisiteVirtuelle, setUrlVisiteVirtuelle] =
    useState("");

  const [videoUrl, setVideoUrl] = useState("");

  const [imagePrincipale, setImagePrincipale] =
    useState<File | null>(null);

  const [imagesSupplementaires, setImagesSupplementaires] =
    useState<File[]>([]);

  const [previewPrincipale, setPreviewPrincipale] =
    useState<string | null>(null);

  const [error, setError] = useState<string | null>(
    null
  );

  /*
   * Protection de la page
   */
  useEffect(() => {
    if (!hydrated) return;

    if (!isAuthenticated) {
      router.replace("/");
      return;
    }

    if (!isAgent) {
      router.replace("/biens");
    }
  }, [
    hydrated,
    isAuthenticated,
    isAgent,
    router,
  ]);

  /*
   * Pré-remplissage du formulaire
   */
  useEffect(() => {
    if (!bien) return;

    setTitre(bien.titre ?? "");
    setDescription(bien.description ?? "");
    setTypeBien(bien.type_bien ?? "");
    setPrix(String(bien.prix ?? ""));
    setSurface(String(bien.surface ?? ""));
    setChambres(String(bien.chambres ?? ""));
    setSallesDeBain(
      String(bien.salles_de_bain ?? "")
    );

    setTypeTransaction(bien.type_transaction ?? "");

    setLocalisation(
      String(bien.localisation?.id ?? "")
    );

    setStatus(bien.status ?? "disponible");

    setUrlVisiteVirtuelle(
      bien.url_visite_virtuelle ?? ""
    );

    setVideoUrl(bien.video_url ?? "");

    setPreviewPrincipale(
      bien.image_principale ?? null
    );
  }, [bien]);

  /*
   * Image principale
   */
  const handleImagePrincipale = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setImagePrincipale(file);

    const preview = URL.createObjectURL(file);
    setPreviewPrincipale(preview);
  };

  /*
   * Images supplémentaires
   */
  const handleImagesSupplementaires = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(
      event.target.files ?? []
    );

    setImagesSupplementaires(files);
  };

  /*
   * Suppression d'une image supplémentaire
   */
  const removeSupplementaryImage = (
    index: number
  ) => {
    setImagesSupplementaires((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  /*
   * Soumission
   */
  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError(null);

    if (!titre.trim()) {
      setError("Le titre est obligatoire.");
      return;
    }

    if (!typeBien) {
      setError("Veuillez sélectionner un type de bien.");
      return;
    }
    if (!typeTransaction) {
      setError("Veuillez sélectionner un type de transaction.");
      return;
    }

    if (!prix || Number(prix) <= 0) {
      setError("Veuillez saisir un prix valide.");
      return;
    }

    if (!surface || Number(surface) <= 0) {
      setError("Veuillez saisir une surface valide.");
      return;
    }

    if (!localisation) {
      setError(
        "La localisation du bien est obligatoire."
      );
      return;
    }

    try {
      await modifierBien.mutateAsync({
        id,
        payload: {
          titre: titre.trim(),
          description,
          type_bien: typeBien,
          prix: Number(prix),
          surface: Number(surface),
          chambres: Number(chambres || 0),
          salles_de_bain: Number(
            sallesDeBain || 0
          ),
          localisation: Number(localisation),
          type_transaction: typeTransaction,
          status,
          url_visite_virtuelle:
            urlVisiteVirtuelle || null,
          video_url: videoUrl || null,
          image_principale: imagePrincipale,
          images_supplementaires:
            imagesSupplementaires,
        },
      });

      router.push("/dashboard");
    } catch (err: any) {
      console.error(err);

      const message =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Une erreur est survenue lors de la modification du bien.";

      setError(message);
    }
  };

  /*
   * Loading
   */
  if (!hydrated || isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Chargement du bien...</span>
        </div>
      </div>
    );
  }

  /*
   * Erreur
   */
  if (isError || !bien) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full text-center">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <Home className="w-7 h-7 text-red-500" />
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            Bien introuvable
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Impossible de charger les informations
            de ce bien.
          </p>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour au dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition"
                aria-label="Retour au dashboard"
              >
                <ArrowLeft className="w-5 h-5 text-slate-700" />
              </Link>

              <div>
                <p className="text-xs text-slate-500">
                  Gestion de mes biens
                </p>

                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Modifier le bien
                </h1>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-sm text-slate-500">
              <Home className="w-4 h-4" />
              <span>
                {bien.titre}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          {/* Erreur */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Informations principales */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">
                Informations principales
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Modifiez les informations générales
                de votre bien.
              </p>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Titre */}
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Titre du bien
                </label>

                <input
                  type="text"
                  value={titre}
                  onChange={(e) =>
                    setTitre(e.target.value)
                  }
                  placeholder="Ex : Belle villa moderne à Dakar"
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                />
              </div>
              {/* Type de transaction */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Type de transaction
                </label>

                <select
                  value={typeTransaction}
                  onChange={(e) => setTypeTransaction(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                >
                  <option value="">Sélectionner</option>
                  {TRANSACTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Type */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Type de bien
                </label>

                <select
                  value={typeBien}
                  onChange={(e) =>
                    setTypeBien(e.target.value)
                  }
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                >
                  <option value="">
                    Sélectionner un type
                  </option>

                  {TYPES_BIEN.map((type) => (
                    <option
                      key={type.value}
                      value={type.value}
                    >
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Statut
                </label>

                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value)
                  }
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                >
                  {STATUTS.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  rows={6}
                  placeholder="Décrivez votre bien..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm outline-none resize-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                />
              </div>
            </div>
          </section>

          {/* Caractéristiques */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">
                Caractéristiques
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Informations concernant les dimensions
                et les pièces.
              </p>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Prix */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Prix
                </label>

                <input
                  type="number"
                  min="0"
                  value={prix}
                  onChange={(e) =>
                    setPrix(e.target.value)
                  }
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              {/* Surface */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Surface (m²)
                </label>

                <input
                  type="number"
                  min="0"
                  value={surface}
                  onChange={(e) =>
                    setSurface(e.target.value)
                  }
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              {/* Chambres */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Chambres
                </label>

                <input
                  type="number"
                  min="0"
                  value={chambres}
                  onChange={(e) =>
                    setChambres(e.target.value)
                  }
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              {/* SDB */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Salles de bain
                </label>

                <input
                  type="number"
                  min="0"
                  value={sallesDeBain}
                  onChange={(e) =>
                    setSallesDeBain(e.target.value)
                  }
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>
            </div>
          </section>

          {/* Images */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">
                Photos du bien
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Modifiez la photo principale ou ajoutez
                de nouvelles photos.
              </p>
            </div>

            <div className="p-6 space-y-6">
              {/* Image principale */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-3">
                  Image principale
                </label>

                <div className="relative w-full max-w-xl">
                  {previewPrincipale ? (
                    <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={previewPrincipale}
                        alt="Image principale"
                        className="w-full h-full object-cover"
                      />

                      <label className="absolute bottom-4 right-4 cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/95 backdrop-blur shadow-lg text-sm font-medium text-slate-800 hover:bg-white transition">
                        <ImagePlus className="w-4 h-4" />
                        Modifier
                        <input
                          type="file"
                          accept="image/*"
                          onChange={
                            handleImagePrincipale
                          }
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center justify-center aspect-video rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 transition">
                      <ImagePlus className="w-8 h-8 text-slate-400" />

                      <span className="mt-3 text-sm font-medium text-slate-700">
                        Ajouter une image principale
                      </span>

                      <span className="mt-1 text-xs text-slate-400">
                        PNG, JPG ou WEBP
                      </span>

                      <input
                        type="file"
                        accept="image/*"
                        onChange={
                          handleImagePrincipale
                        }
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Nouvelles images */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-3">
                  Ajouter des photos
                </label>

                <label className="cursor-pointer flex items-center justify-center gap-2 h-28 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 transition">
                  <ImagePlus className="w-5 h-5 text-slate-400" />

                  <span className="text-sm text-slate-600">
                    Sélectionner plusieurs photos
                  </span>

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={
                      handleImagesSupplementaires
                    }
                    className="hidden"
                  />
                </label>

                {imagesSupplementaires.length >
                  0 && (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {imagesSupplementaires.map(
                      (file, index) => (
                        <div
                          key={`${file.name}-${index}`}
                          className="relative aspect-square rounded-xl overflow-hidden border border-slate-200"
                        >
                          <img
                            src={URL.createObjectURL(
                              file
                            )}
                            alt={file.name}
                            className="w-full h-full object-cover"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              removeSupplementaryImage(
                                index
                              )
                            }
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                            aria-label="Supprimer l'image"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Liens */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">
                Visite virtuelle et vidéo
              </h2>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  URL visite virtuelle
                </label>

                <input
                  type="url"
                  value={urlVisiteVirtuelle}
                  onChange={(e) =>
                    setUrlVisiteVirtuelle(
                      e.target.value
                    )
                  }
                  placeholder="https://..."
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  URL vidéo
                </label>

                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) =>
                    setVideoUrl(e.target.value)
                  }
                  placeholder="https://youtube.com/..."
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pb-8">
            <Link
              href="/dashboard"
              className="h-11 px-5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium inline-flex items-center justify-center hover:bg-slate-50 transition"
            >
              Annuler
            </Link>

            <button
              type="submit"
              disabled={modifierBien.isPending}
              className="h-11 px-6 rounded-xl bg-slate-900 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition"
            >
              {modifierBien.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Enregistrer les modifications
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}