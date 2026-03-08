"use client";
import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import "leaflet/dist/leaflet.css";

// Dynamic import with SSR disabled to prevent "window is not defined" error
const MapContainer = dynamic(
    () => import("react-leaflet").then((mod) => mod.MapContainer),
    { ssr: false }
);
const TileLayer = dynamic(
    () => import("react-leaflet").then((mod) => mod.TileLayer),
    { ssr: false }
);
const Marker = dynamic(
    () => import("react-leaflet").then((mod) => mod.Marker),
    { ssr: false }
);
const Popup = dynamic(
    () => import("react-leaflet").then((mod) => mod.Popup),
    { ssr: false }
);
const Polyline = dynamic(
    () => import("react-leaflet").then((mod) => mod.Polyline),
    { ssr: false }
);

export default function MapLive({
    center,
    zoom = 13,
    markers = [],
    path = [],
    patientPos = null,
    plannedRoute = [],
}) {
    const [L, setL] = useState(null);

    useEffect(() => {
        // Import Leaflet dynamically
        import("leaflet").then((leaflet) => {
            // Fix missing marker icon issue in Next.js
            delete leaflet.Icon.Default.prototype._getIconUrl;

            leaflet.Icon.Default.mergeOptions({
                iconRetinaUrl:
                    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
                iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
                shadowUrl:
                    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
            });

            setL(leaflet);
        });
    }, []);

    if (!L) {
        return (
            <div className="w-full h-full min-h-[400px] flex items-center justify-center bg-gray-100 rounded-xl border border-gray-200">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    // Custom icon for hospitals
    const hospitalIcon = new L.Icon({
        iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    // Custom icon for patient
    const patientIcon = new L.Icon({
        iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    return (
        <div className="w-full h-full min-h-[400px] rounded-xl overflow-hidden border border-gray-200 shadow-sm relative z-0">
            <MapContainer
                center={center}
                zoom={zoom}
                style={{ height: "100%", width: "100%" }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {markers.map((m, idx) => (
                    <Marker
                        key={idx}
                        position={[m.lat, m.lng]}
                        icon={m.type === "hospital" ? hospitalIcon : new L.Icon.Default()}
                    >
                        <Popup>{m.label}</Popup>
                    </Marker>
                ))}

                {patientPos && (
                    <Marker
                        position={[patientPos.lat, patientPos.lng]}
                        icon={patientIcon}
                    >
                        <Popup>Your Location</Popup>
                    </Marker>
                )}

                {path.length > 0 && (
                    <Polyline positions={path} color="blue" weight={4} opacity={0.7} />
                )}

                {plannedRoute && plannedRoute.length > 0 && (
                    <Polyline positions={plannedRoute} color="purple" weight={4} opacity={0.6} dashArray="10, 10" />
                )}
            </MapContainer>
        </div>
    );
}
