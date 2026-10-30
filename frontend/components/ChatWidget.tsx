"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import { useMessages, useSendMessage } from "@/hooks/use-messages";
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
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { isAuthenticated, user } = useAuthStore();
  const { setLoginModalOpen } = useUIStore();
  const { data: messages, isLoading } = useMessages(bienId);
  const sendMessage = useSendMessage();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    sendMessage.mutate({
      bien: bienId,
      receiver: agentId,
      content: input.trim(),
    });
    setInput("");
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

  // ✅ S'assurer que messages est toujours un tableau
  const messagesList = Array.isArray(messages) ? messages : [];

  return (
    <>
      {/* Bouton flottant */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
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
                <div className="font-semibold text-sm">Discuter avec l'agent</div>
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
                // ✅ Correction : Utilisation de messagesList au lieu de messages
                messagesList.map((msg: any) => {
                  const isMe = msg.sender === user?.id;
                  return (
                    <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                        isMe 
                          ? "bg-primary text-white rounded-br-md" 
                          : "bg-surface text-foreground rounded-bl-md border border-border"
                      }`}>
                        <p>{msg.content}</p>
                        <div className={`text-[10px] mt-1 ${isMe ? "text-white/60" : "text-muted"}`}>
                          {/* ✅ Correction : Gestion de la date */}
                          {format(
                            typeof msg.created_at === 'string' 
                              ? new Date(msg.created_at) 
                              : msg.created_at,
                            "HH:mm", 
                            { locale: fr }
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-3 border-t border-border bg-white">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Écrivez un message..."
                  className="flex-1 px-4 py-2.5 bg-surface rounded-full text-sm border border-border focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sendMessage.isPending}
                  className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary-hover transition-colors disabled:opacity-50"
                >
                  {sendMessage.isPending ? (
                    <Loader2 size={16} className="animate-spin" />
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