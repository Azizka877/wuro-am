// components/VideoEmbed.tsx
"use client";
import { useState } from "react";
import { Play } from "lucide-react";

export function VideoEmbed({ url, titre }: { url: string; titre: string }) {
  const [loaded, setLoaded] = useState(false);

  // Extrait l'ID YouTube (gère youtube.com/watch?v= et youtu.be/)
    // Extrait l'ID YouTube (gère watch, youtu.be, ET les Shorts)
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]+)/);
  const videoId = match?.[1];

  if (!videoId) return null;

  if (!loaded) {
    // ⬇️ FACADE : juste une image, zéro JavaScript YouTube chargé
    return (
      <button
        onClick={() => setLoaded(true)}
        className="relative w-full aspect-video rounded-2xl overflow-hidden group"
      >
        <img
          src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
          alt={titre}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/40 transition-colors">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
            <Play size={28} className="text-primary ml-1" />
          </div>
        </div>
      </button>
    );
  }

  return (
    <iframe
      src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
      className="w-full aspect-video rounded-2xl"
      allow="autoplay; encrypted-media"
      allowFullScreen
      title={titre}
    />
  );
}