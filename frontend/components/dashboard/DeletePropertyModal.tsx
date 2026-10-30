"use client";

import {
  useState,
} from "react";

import ConfirmModal from "@/components/ConfirmModal";

import {
  useSupprimerBien,
} from "@/hooks/use-biens";

interface DeletePropertyModalProps {
  isOpen: boolean;
  bienId: number | null;
  bienTitle?: string;
  onClose: () => void;
}

export default function DeletePropertyModal({
  isOpen,
  bienId,
  bienTitle,
  onClose,
}: DeletePropertyModalProps) {
  const [error, setError] =
    useState<string | null>(null);

  const mutation =
    useSupprimerBien();

  const handleConfirm = async () => {
    if (bienId === null) {
      return;
    }

    setError(null);

    try {
      await mutation.mutateAsync(
        bienId
      );

      onClose();
    } catch {
      setError(
        "Impossible de supprimer ce bien. Veuillez réessayer."
      );
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div>
      <ConfirmModal
        isOpen={isOpen}
        onClose={() => {
          if (!mutation.isPending) {
            setError(null);
            onClose();
          }
        }}
        onConfirm={handleConfirm}
        title="Supprimer ce bien ?"
        message={`Cette action supprimera l'annonce${
          bienTitle
            ? ` « ${bienTitle} »`
            : ""
        }. Cette opération est irréversible.`}
        isLoading={
          mutation.isPending
        }
        confirmText="Supprimer"
        cancelText="Annuler"
      />

      {error && (
        <div className="fixed bottom-5 left-1/2 z-[110] -translate-x-1/2 rounded-xl bg-red-600 px-4 py-3 text-sm font-medium text-white shadow-lg">
          {error}
        </div>
      )}
    </div>
  );
}