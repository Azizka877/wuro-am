const STATUTS: Record<string, { label: string; classes: string }> = {
  disponible: { label: "Disponible", classes: "bg-green-500" },
  en_negociation: { label: "En négociation", classes: "bg-amber-500" },
  reserve: { label: "Réservé", classes: "bg-blue-500" },
  loue: { label: "Loué", classes: "bg-violet-600" },
  vendu: { label: "Vendu", classes: "bg-red-500" },
};

export default function BadgeStatut({ status }: { status: string }) {
  const st = STATUTS[status] ?? {
    label: status.replace("_", " "),
    classes: "bg-slate-500",
  };
  return (
    <span className={`${st.classes} text-white text-xs font-medium px-3 py-1 rounded-full`}>
      {st.label}
    </span>
  );
}

export function statutLabel(status: string): string {
  return STATUTS[status]?.label ?? status.replace("_", " ");
}