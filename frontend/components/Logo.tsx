"use client";

import { motion } from "framer-motion";

interface LogoProps {
  variant?: "default" | "vertical" | "icon" | "white";
  size?: "sm" | "md" | "lg" | "xl";
  animated?: boolean;
  className?: string;
}

const sizesMap = {
  sm: { icon: 28, textMain: 20, textSub: 14, spacing: 8 },
  md: { icon: 36, textMain: 26, textSub: 18, spacing: 10 },
  lg: { icon: 48, textMain: 34, textSub: 24, spacing: 12 },
  xl: { icon: 64, textMain: 48, textSub: 32, spacing: 16 },
};

export default function Logo({
  variant = "default",
  size = "md",
  animated = false,
  className = "",
}: LogoProps) {
  const s = sizesMap[size];
  const isWhite = variant === "white";
  const textColor = isWhite ? "#ffffff" : "#0f172a";
  const subTextColor = isWhite ? "#a5b4fc" : "#4f46e5"; // indigo-300 ou indigo-600
  const sunColor = isWhite ? "#fbbf24" : "#f59e0b"; // amber
  const houseColor = isWhite ? "#ffffff" : "#0f172a";

  const IconSvg = (
    <svg
      width={s.icon}
      height={s.icon}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flex-shrink-0"
    >
      {/* Cercle soleil/baobab */}
      <circle cx="32" cy="32" r="30" fill={sunColor} opacity="0.12" />
      <circle cx="32" cy="32" r="24" fill={sunColor} opacity="0.08" />
      
      {/* Toit maison */}
      <motion.path
        d="M18 34 L32 16 L46 34"
        stroke={houseColor}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        initial={animated ? { pathLength: 0 } : false}
        animate={animated ? { pathLength: 1 } : false}
        transition={{ duration: 0.8, ease: "easeInOut" }}
      />
      
      {/* Murs */}
      <motion.path
        d="M22 34 L22 50 M42 34 L42 50"
        stroke={houseColor}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        initial={animated ? { pathLength: 0 } : false}
        animate={animated ? { pathLength: 1 } : false}
        transition={{ duration: 0.6, delay: 0.3, ease: "easeInOut" }}
      />
      <motion.path
        d="M20 50 L44 50"
        stroke={houseColor}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        initial={animated ? { pathLength: 0 } : false}
        animate={animated ? { pathLength: 1 } : false}
        transition={{ duration: 0.5, delay: 0.5, ease: "easeInOut" }}
      />
      
      {/* Porte */}
      <motion.path
        d="M28 50 L28 40 Q32 36 36 40 L36 50"
        stroke={isWhite ? "#fbbf24" : "#c2410c"}
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        initial={animated ? { opacity: 0 } : false}
        animate={animated ? { opacity: 1 } : false}
        transition={{ duration: 0.4, delay: 0.8 }}
      />
    </svg>
  );

  const TextSvg = (
    <div className="flex flex-col leading-none" style={{ gap: 2 }}>
      <span
        className="font-bold tracking-tight"
        style={{
          fontSize: s.textMain,
          color: textColor,
          fontFamily: "var(--font-inter), system-ui, sans-serif",
          letterSpacing: "-0.02em",
          lineHeight: 1.1,
        }}
      >
        WURO
      </span>
      <span
        className="font-light tracking-[0.15em] uppercase"
        style={{
          fontSize: s.textSub,
          color: subTextColor,
          fontFamily: "var(--font-inter), system-ui, sans-serif",
          lineHeight: 1.1,
        }}
      >
        AM
      </span>
    </div>
  );

  if (variant === "icon") {
    return (
      <motion.div
        className={`inline-flex items-center justify-center ${className}`}
        whileHover={{ scale: 1.05 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
      >
        {IconSvg}
      </motion.div>
    );
  }

  if (variant === "vertical") {
    return (
      <motion.div
        className={`inline-flex flex-col items-center gap-3 ${className}`}
        initial={animated ? { opacity: 0, y: 20 } : false}
        animate={animated ? { opacity: 1, y: 0 } : false}
        transition={{ duration: 0.6 }}
      >
        {IconSvg}
        {TextSvg}
      </motion.div>
    );
  }

  // default & white (horizontal)
  return (
    <motion.div
      className={`inline-flex items-center ${className}`}
      style={{ gap: s.spacing }}
      initial={animated ? { opacity: 0, x: -20 } : false}
      animate={animated ? { opacity: 1, x: 0 } : false}
      transition={{ duration: 0.5 }}
      whileHover={{ scale: 1.02 }}
    >
      {IconSvg}
      {TextSvg}
    </motion.div>
  );
}