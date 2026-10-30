import { BadgeCheck, Clock, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface VerificationBadgeProps {
  statut?: string;
  size?: "sm" | "md";
}

export default function VerificationBadge({ statut, size = "md" }: VerificationBadgeProps) {
  if (!statut || statut === "refuse") return null;

  if (statut === "verifie") {
    return (
      <span className={cn(
        "inline-flex items-center gap-1 font-medium",
        size === "sm" ? "text-[11px]" : "text-xs"
      )}>
        <BadgeCheck size={size === "sm" ? 14 : 16} className="text-blue-500 fill-blue-500 text-white" />
        <span className="text-blue-600">Agent certifié</span>
      </span>
    );
  }

  if (statut === "en_attente") {
    return (
      <span className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-medium",
        size === "sm" && "text-[10px]"
      )}>
        <Clock size={12} className="animate-pulse" />
        En attente
      </span>
    );
  }

  return null;
}