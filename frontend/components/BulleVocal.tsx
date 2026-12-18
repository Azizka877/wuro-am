"use client";

import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const BARRES = [
  7, 11, 15, 9, 17, 12, 8, 16, 10, 14, 7, 18, 11, 9, 15, 8, 13, 17, 10, 12, 8,
  16, 11, 9,
];

export const formaterDuree = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

type BulleVocalProps = {
  /** URL Cloudinary du vocal */
  url: string;
  /** Durée en secondes (peut être absente) */
  duree?: number | null;
  /** true = bulle envoyée par l'utilisateur courant */
  mien: boolean;
  /** classes supplémentaires pour le conteneur */
  className?: string;
};

export default function BulleVocal({
  url,
  duree,
  mien,
  className = "",
}: BulleVocalProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [enLecture, setEnLecture] = useState(false);
  const [progression, setProgression] = useState(0);
  const [dureeReelle, setDureeReelle] = useState<number | null>(null);

  const basculer = () => {
    const el = audioRef.current;
    if (!el) return;
    document.querySelectorAll("audio").forEach((a) => {
      if (a !== el) a.pause();
    });
    if (el.paused) {
      el.play();
      setEnLecture(true);
    } else {
      el.pause();
      setEnLecture(false);
    }
  };

  const total = dureeReelle ?? duree ?? 0;

  return (
    <div className={`flex min-w-[190px] items-center gap-3 ${className}`}>
      <button
        type="button"
        onClick={basculer}
        aria-label={enLecture ? "Pause" : "Écouter"}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          mien ? "bg-white/25 text-white" : "bg-primary text-white"
        }`}
      >
        {enLecture ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
      </button>

      <div className="flex h-5 flex-1 items-center gap-[2px]">
        {BARRES.map((h, i) => {
          const rempli = total > 0 && (i / BARRES.length) * 100 <= progression;
          return (
            <span
              key={i}
              style={{ height: `${h}px` }}
              className={`w-[3px] rounded-full ${mien ? "bg-white" : "bg-primary"} ${
                rempli ? "opacity-100" : "opacity-35"
              }`}
            />
          );
        })}
      </div>

      <span
        className={`shrink-0 text-xs tabular-nums ${
          mien ? "text-white/80" : "text-gray-500"
        }`}
      >
        {formaterDuree(total)}
      </span>

      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onLoadedMetadata={() => {
          const d = audioRef.current?.duration;
          if (d && isFinite(d)) setDureeReelle(Math.round(d));
        }}
        onTimeUpdate={() => {
          const el = audioRef.current;
          if (el?.duration) setProgression((el.currentTime / el.duration) * 100);
        }}
        onEnded={() => {
          setEnLecture(false);
          setProgression(0);
          if (audioRef.current) audioRef.current.currentTime = 0;
        }}
        hidden
      />
    </div>
  );
}