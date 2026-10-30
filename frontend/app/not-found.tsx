import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          Page introuvable
        </h1>

        <p className="mt-2 text-slate-500">
          Cette page n'existe pas ou a été déplacée.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800"
          >
            Retour à l'accueil
          </Link>

          <Link
            href="/biens"
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Parcourir les biens
          </Link>
        </div>
      </div>
    </main>
  );
}