"use client";

import {
  motion,
  AnimatePresence,
} from "framer-motion";

import {
  AlertTriangle,
  X,
} from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;

  title: string;
  message: string;

  isLoading?: boolean;

  confirmText?: string;
  cancelText?: string;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  isLoading = false,
  confirmText = "Confirmer",
  cancelText = "Annuler",
}: ConfirmModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{
          opacity: 0,
        }}
        animate={{
          opacity: 1,
        }}
        exit={{
          opacity: 0,
        }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{
            scale: 0.95,
            opacity: 0,
          }}
          animate={{
            scale: 1,
            opacity: 1,
          }}
          exit={{
            scale: 0.95,
            opacity: 0,
          }}
          onClick={(event) =>
            event.stopPropagation()
          }
          className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Fermer"
            className="absolute right-4 top-4 text-muted transition hover:text-foreground disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <AlertTriangle
              size={24}
              className="text-red-600"
            />
          </div>

          <h3 className="mb-2 text-lg font-bold text-foreground">
            {title}
          </h3>

          <p className="mb-6 text-sm text-secondary">
            {message}
          </p>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium text-secondary transition-colors hover:bg-surface disabled:opacity-50"
            >
              {cancelText}
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={isLoading}
              className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-medium text-white transition-all hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading
                ? "Suppression..."
                : confirmText}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}