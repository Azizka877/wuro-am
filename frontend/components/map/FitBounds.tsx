// components/map/FitBounds.tsx
"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";

interface FitBoundsProps {
  points: [number, number][];
}

export function FitBounds({ points }: FitBoundsProps) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;           // 0 bien → on ne touche pas à la carte

    if (points.length === 1) {
      // 1 seul bien → centrage fixe (fitBounds avec 1 point zoomerait à fond)
      map.setView(points[0], 14);
      return;
    }

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
  }, [map, points]);

  return null;
}