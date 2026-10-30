"use client";

import { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";
import Link from "next/link";
import Image from "next/image";
import type { Bien } from "@/types/bien";
import { Prix } from "@/components/Prix";
import { FitBounds } from "@/components/map/FitBounds";

// Icône personnalisée pour les marqueurs
const customIcon = new Icon({
  iconUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%234f46e5'%3E%3Cpath d='M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zM7 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0 2.88-2.88 7.19-5 10-2.12-2.81-5-7.12-5-10z'/%3E%3Ccircle cx='12' cy='9' r='2.5' fill='white'/%3E%3C/svg%3E",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});


// Coordonnées approximatives des villes du Sénégal
const cityCoords: Record<string, [number, number]> = {
  Dakar: [14.7167, -17.4677],
  Thiès: [14.7894, -16.9256],
  "Saint-Louis": [16.0179, -16.4896],
  Mbour: [14.4102, -16.9666],
  Ziguinchor: [12.5833, -16.2667],
};

function getCoords(ville: string, id: number): [number, number] {
  const base = cityCoords[ville] || [14.7167, -17.4677];
  // Décalage déterministe basé sur l'id → positions STABLES entre les refetchs
  const offsetLat = Math.sin(id * 12.9898) * 0.008;
  const offsetLng = Math.cos(id * 78.233) * 0.008;
  return [base[0] + offsetLat, base[1] + offsetLng];
}

interface MapViewProps {
  properties: Bien[];
  onMarkerClick?: (id: number) => void;
}

export default function MapView({ properties, onMarkerClick }: MapViewProps) {
  const center: [number, number] = [14.7167, -17.4677];

  const markers = useMemo(
    () =>
      properties.map((p) => ({
        ...p,
        coords: getCoords(p.localisation?.ville || "Dakar", p.id),
      })),
    [properties]
  );

   const points = useMemo(
    () => markers.map((m) => m.coords),
    [markers]
  );
  return (
    <div className="w-full h-[calc(100vh-200px)] min-h-[500px] rounded-2xl overflow-hidden border border-border shadow-sm">
      <MapContainer center={center} zoom={12} scrollWheelZoom={true} style={{ height: "100%", width: "100%" }}>
        <FitBounds points={points} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {markers.map((property) => (
          <Marker
            key={property.id}
            position={property.coords}
            icon={customIcon}
            eventHandlers={{ click: () => onMarkerClick?.(property.id) }}
          >
            <Popup className="w-64">
              <Link href={`/biens/${property.id}`} className="block">
                <div className="relative w-full h-32 rounded-lg overflow-hidden mb-2 bg-surface">
                  {property.image_principale ? (
                    <Image
                      src={property.image_principale}
                      alt={property.titre}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted text-xs">
                      Pas d'image
                    </div>
                  )}
                </div>

                {/* ✅ Gère string | number + conversion de devise automatique */}
                <Prix montant={property.prix} className="block font-bold text-sm text-primary" />

                <h3 className="font-semibold text-foreground text-sm line-clamp-1 mt-0.5">
                  {property.titre}
                </h3>
                <div className="flex items-center gap-2 text-xs text-muted mt-1">
                  <span>{property.localisation?.ville}</span>
                  <span>•</span>
                  <span>{property.surface} m²</span>
                </div>
                <div className="mt-2 text-xs text-primary font-medium">Voir le détail →</div>
              </Link>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}