"use client";

import { useState, useRef, useEffect } from "react";
import BulleVocal from "@/components/BulleVocal";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, MessageCircle, Pencil, Send, Trash2, X,  Mic } from "lucide-react";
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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

interface ChatWidgetProps {
  bienId: number;
  agentId: number;
  agentName: string;
  defaultOpen?: boolean; 
}

export default function ChatWidget({ bienId, agentId, agentName, defaultOpen=false }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [input, setInput] = useState("");
  const [editantId, setEditantId] = useState<number | null>(null);
  const [enSuppressionId, setEnSuppressionId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [enregistrement, setEnregistrement] = useState(false);
  const [secondes, setSecondes] = useState(0);
  const [erreurMicro, setErreurMicro] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const secondesRef = useRef(0);
  const queryClient = useQueryClient();
  

  const { isAuthenticated, user } = useAuthStore();
  const { setLoginModalOpen } = useUIStore();
  const { data: messages, isLoading } = useMessages(bienId, agentId);
  const sendMessage = useSendMessage();
  const modifier = useModifierMessage(bienId);
  const supprimer = useSupprimerMessage(bienId);

  const messagesList = Array.isArray(messages) ? messages : [];
    // Nom de l'interlocuteur : prop si fournie, sinon déduit des messages (cas propriétaire qui répond)
  const nomInterlocuteur =
    agentName || messagesList.find((m) => m.sender !== user?.id)?.sender_name || "cet utilisateur";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

 useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const hauteur = el.scrollHeight + (el.offsetHeight - el.clientHeight);
    el.style.height = `${Math.min(hauteur, 120)}px`;
    el.style.overflowY = hauteur > 120 ? "auto" : "hidden";
  }, [input]);
  
useEffect(() => {
  return () => {
    recorderRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
  };
}, []);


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

   const envoyer = () => {
    const texte = input.trim();
    if (!texte || sendMessage.isPending || modifier.isPending) return;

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

 const envoyerVocalMutation = useMutation({
  mutationFn: async (formData: FormData) => {
    const { data } = await api.post("/messages/", formData); // ← MÊME chemin que useSendMessage
    return data;
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["messages"] });
  },
  onError: () => {
    setErreurMicro("L'envoi du vocal a échoué, réessaie.");
    setTimeout(() => setErreurMicro(""), 4000);
  },
});



const formatTemps = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const nettoyerMicro = () => {
  if (timerRef.current) {
    clearInterval(timerRef.current);
    timerRef.current = null;
  }
  streamRef.current?.getTracks().forEach((t) => t.stop());
  streamRef.current = null;
  recorderRef.current = null;
  setEnregistrement(false);
  setSecondes(0);
  secondesRef.current = 0;
};

const arreterEnregistrement = () => {
  if (recorderRef.current && recorderRef.current.state !== "inactive") {
    recorderRef.current.stop(); // onstop fera l'envoi ET le nettoyage
  } else {
    nettoyerMicro(); // sécurité : recorder déjà mort, on referme juste la barre
  }
};

const annulerEnregistrement = () => {
  if (recorderRef.current) recorderRef.current.onstop = null; // bloque l'envoi
  recorderRef.current?.stop();
  nettoyerMicro();
};

const envoyerVocal = (blob: Blob, duree: number) => {
  const fd = new FormData();
  fd.append("bien", String(bienId));
  fd.append("receiver", String(agentId));
  fd.append("duree", String(duree));
  const extension = blob.type.includes("mp4")
    ? "m4a"
    : blob.type.includes("ogg")
      ? "ogg"
      : "webm";
  fd.append(
    "fichier_audio",
    new File([blob], `vocal-${Date.now()}.${extension}`, { type: blob.type })
  );
  envoyerVocalMutation.mutate(fd);
};

const demarrerEnregistrement = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;

    const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")
          ? "audio/ogg;codecs=opus"
          : "";

    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    chunksRef.current = [];

    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

     rec.onstop = () => {
      // 1) on capture TOUT avant le moindre nettoyage
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
      const duree = secondesRef.current;   // ← capturée AVANT que quiconque la remette à zéro

      // 2) seulement maintenant, on nettoie
      nettoyerMicro();

      // 3) anti-tap : prévenir au lieu de mourir en silence
      if (blob.size === 0 || duree < 1) {
        setErreurMicro("Vocal trop court, réessaie.");
        setTimeout(() => setErreurMicro(""), 3000);
        return;
      }
      envoyerVocal(blob, duree);
    };

    rec.start();
    recorderRef.current = rec;
    setEnregistrement(true);
    setErreurMicro("");

    timerRef.current = window.setInterval(() => {
      secondesRef.current += 1;
      setSecondes(secondesRef.current);
      if (secondesRef.current >= 120) arreterEnregistrement(); // max 2 min
    }, 1000);
  } catch {
    setErreurMicro("Micro inaccessible. Autorise le microphone dans ton navigateur.");
    setTimeout(() => setErreurMicro(""), 4000);
  }
};

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    envoyer();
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
                <div className="font-semibold text-sm">
                  {agentName ? "Discuter avec l'agent" : "Conversation"}
                </div>
                <div className="text-xs text-white/70">{nomInterlocuteur}</div>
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
                            {msg.audio ? (
                          <BulleVocal url={msg.audio} duree={msg.duree} mien={msg.sender === user?.id} />
                        ) : (
                          <p className="whitespace-pre-wrap break-words text-sm">{msg.content}</p>
                        )}
                                                    <div className={`text-[10px] mt-1 ${isMe ? "text-white/60" : "text-muted"}`}>
                              {format(new Date(msg.created_at), "HH:mm", { locale: fr })}
                            </div>

                          {/* Actions au survol : mes messages, hors édition */}
                          {isMe && !enEdition && (
                            <div className="absolute -top-2 -left-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                              {!msg.audio && (
                                <button
                                  type="button"
                                  aria-label="Modifier"
                                  onClick={() => commencerEdition(msg)}
                                  className="rounded-full bg-white p-1.5 shadow-md ring-1 ring-border hover:bg-surface"
                                >
                                  <Pencil size={11} className="text-foreground" />
                                </button>
                              )}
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
              {erreurMicro && (
              <p className="px-3 pb-1 text-xs text-red-500">{erreurMicro}</p>
            )}

            {enregistrement ? (
  <div className="flex w-full items-center gap-3 rounded-2xl bg-red-50 px-4 py-3">
    <span className="relative flex h-3 w-3 shrink-0">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
      <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
    </span>
    <span className="text-sm font-semibold tabular-nums text-red-600">
      {formatTemps(secondes)}
    </span>
    <span className="flex-1 text-sm text-red-500">Enregistrement en cours…</span>
    <button
      type="button"
      onClick={annulerEnregistrement}
      title="Annuler"
      className="rounded-full p-2 text-red-500 transition hover:bg-red-100"
    >
      <Trash2 size={18} />
    </button>
    <button
      type="button"
      onClick={arreterEnregistrement}
      title="Envoyer le vocal"
      className="rounded-full bg-red-500 p-2 text-white transition hover:bg-red-600"
    >
      <Send size={18} />
    </button>
  </div>
) : (
  <div className="flex items-end gap-2">
    {editantId == null && (
      <button
        type="button"
        onClick={demarrerEnregistrement}
        title="Message vocal"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600 transition hover:bg-gray-200"
      >
        <Mic size={20} />
      </button>
    )}

    <textarea
      ref={inputRef}
      rows={1}
      value={input}
      onChange={(e) => setInput(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          toutFermer();
          return;
        }
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
          e.preventDefault();
          envoyer();
        }
      }}
      placeholder={editantId != null ? "Modifiez votre message…" : "Écrivez un message..."}
      className="max-h-[120px] flex-1 resize-none px-4 py-2.5 bg-surface rounded-2xl text-sm border border-border focus:outline-none focus:border-primary leading-6"
    />

    <button
      type="submit"
      disabled={!input.trim() || sendMessage.isPending || modifier.isPending}
      className="w-10 h-10 shrink-0 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary-hover transition-colors disabled:opacity-50"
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
)}
              
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}