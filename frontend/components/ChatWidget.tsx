"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, MessageCircle, Pencil, Send, Trash2, X } from "lucide-react";
import {
  useMessages,
  useSendMessage,
  useModifierMessage,
  useSupprimerMessage,
  type Message,
} from "@/hooks/use-messages";
import { useAuthStore } from "@/stores/auth-store";
import { useUIStore } from "@/stores/ui-store";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface ChatWidgetProps {
  bienId: number;
  agentId: number;
  agentName: string;
}

export default function ChatWidget({ bienId, agentId, agentName }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [editantId, setEditantId] = useState<number | null>(null);
  const [enSuppressionId, setEnSuppressionId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { isAuthenticated, user } = useAuthStore();
  const { setLoginModalOpen } = useUIStore();
  const { data: messages, isLoading } = useMessages(bienId);
  const sendMessage = useSendMessage();
  const modifier = useModifierMessage(bienId);
  const supprimer = useSupprimerMessage(bienId);

  const messagesList = Array.isArray(messages) ? messages : [];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const annulerEdition = () => {
    setEditantId(null);
    setInput("");
  };

  const toutFermer = () => {
    annulerEdition();
    setEnSuppressionId(null);
  };

  const commencerEdition = (msg: Message) => {
    setEditantId(msg.id);
    setInput(msg.content);
    inputRef.current?.focus();
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const texte = input.trim();
    if (!texte) return;

    if (editantId != null) {
      modifier.mutate(
        { id: editantId, content: texte },
        { onSuccess: () => annulerEdition() }
      );
    } else {
      sendMessage.mutate({ bien: bienId, receiver: agentId, content: texte });
      setInput("");
    }
  };

  if (!isAuthenticated) {
    return (
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setLoginModalOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-lg shadow-primary/30 flex items-center justify-center z-50"
      >
        <MessageCircle size={24} />
      </motion.button>
    );
  }

  return (
    <>
      {/* Bouton flottant */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          if (isOpen) toutFermer(); // refermer le chat annule édition ET confirmation
          setIsOpen(!isOpen);
        }}
        className="fixed bottom-6 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-lg shadow-primary/30 flex items-center justify-center z-50"
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </motion.button>

      {/* Fenêtre de chat */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 w-[380px] max-w-[calc(100vw-48px)] bg-white rounded-2xl shadow-2xl border border-border z-50 overflow-hidden flex flex-col"
            style={{ height: "500px" }}
          >
            {/* Header */}
            <div className="bg-primary text-white px-5 py-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <MessageCircle size={20} />
              </div>
              <div>
                <div className="font-semibold text-sm">Discuter avec l&apos;agent</div>
                <div className="text-xs text-white/70">{agentName}</div>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="animate-spin text-primary" size={20} />
                </div>
              ) : messagesList.length === 0 ? (
                <div className="text-center py-8 text-muted text-sm">
                  Envoyez le premier message à propos de ce bien.
                </div>
              ) : (
                messagesList.map((msg: Message) => {
                  const isMe = msg.sender === user?.id;
                  const enEdition = editantId === msg.id;
                  const enSuppression = enSuppressionId === msg.id;

                  return (
                    <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`group relative max-w-[80%] px-4 py-2.5 rounded-2xl text-sm transition-colors ${
                          enSuppression
                            ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                            : isMe
                              ? "bg-primary text-white rounded-br-md"
                              : "bg-surface text-foreground rounded-bl-md border border-border"
                        } ${enEdition ? "opacity-60 ring-1 ring-primary/40" : ""}`}
                      >
                        {enSuppression ? (
                          /* Confirmation inline, dans la bulle */
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium">Supprimer ce message ?</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={supprimer.isPending}
                                onClick={() =>
                                  supprimer.mutate(msg.id, {
                                    onSettled: () => setEnSuppressionId(null),
                                  })
                                }
                                className="flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                              >
                                {supprimer.isPending ? (
                                  <Loader2 size={10} className="animate-spin" />
                                ) : (
                                  <Trash2 size={10} />
                                )}
                                Supprimer
                              </button>
                              <button
                                type="button"
                                onClick={() => setEnSuppressionId(null)}
                                className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                              >
                                Annuler
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="whitespace-pre-line break-words">{msg.content}</p>
                            <div className={`text-[10px] mt-1 ${isMe ? "text-white/60" : "text-muted"}`}>
                              {format(new Date(msg.created_at), "HH:mm", { locale: fr })}
                            </div>

                            {/* Actions au survol : mes messages, hors édition et hors confirmation */}
                            {isMe && !enEdition && (
                              <div className="absolute -top-2 -left-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                                <button
                                  type="button"
                                  aria-label="Modifier"
                                  onClick={() => commencerEdition(msg)}
                                  className="rounded-full bg-white p-1.5 shadow-md ring-1 ring-border hover:bg-surface"
                                >
                                  <Pencil size={11} className="text-foreground" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Supprimer"
                                  onClick={() => setEnSuppressionId(msg.id)}
                                  className="rounded-full bg-white p-1.5 shadow-md ring-1 ring-border hover:bg-red-50"
                                >
                                  <Trash2 size={11} className="text-red-500" />
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-3 border-t border-border bg-white">
              {editantId != null && (
                <div className="mb-2 flex items-center justify-between rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-700">
                  <span>Modification du message…</span>
                  <button
                    type="button"
                    onClick={annulerEdition}
                    className="font-semibold hover:text-amber-900"
                  >
                    Annuler ✕
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") toutFermer();
                  }}
                  placeholder={editantId != null ? "Modifiez votre message…" : "Écrivez un message..."}
                  className="flex-1 px-4 py-2.5 bg-surface rounded-full text-sm border border-border focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sendMessage.isPending || modifier.isPending}
                  className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary-hover transition-colors disabled:opacity-50"
                >
                  {sendMessage.isPending || modifier.isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : editantId != null ? (
                    <Check size={16} />
                  ) : (
                    <Send size={16} />
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}