import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export function calculateDistance(lat1, lon1, lat2, lon2) {
    // Haversine formula
    const R = 6371; // km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export async function fetchNearbyHospitals(lat, lng) {
    // Fetch amenities=hospital around 5km radius
    const radiusInMeters = 5000;
    const query = `
    [out:json][timeout:25];
    (
      node["amenity"="hospital"](around:${radiusInMeters},${lat},${lng});
      way["amenity"="hospital"](around:${radiusInMeters},${lat},${lng});
      relation["amenity"="hospital"](around:${radiusInMeters},${lat},${lng});
    );
    out center;
  `;
    try {
        const res = await fetch("https://overpass-api.de/api/interpreter", {
            method: "POST",
            body: query,
        });
        const data = await res.json();
        return data.elements.map((el) => {
            // For ways and relations, overpass provides `center` when using `out center;`
            // For nodes, it provides lat/lon directly.
            const elLat = el.lat || (el.center && el.center.lat);
            const elLng = el.lon || (el.center && el.center.lon);
            return {
                id: el.id,
                name: el.tags?.name || "Unknown Hospital",
                lat: elLat,
                lng: elLng,
            };
        });
    } catch (err) {
        console.error("Error fetching hospitals:", err);
        return [];
    }
}

export async function fetchRoute(startLat, startLng, endLat, endLng) {
    try {
        // Build the OSRM endpoint URL for driving
        // Coordinates in OSRM are longitude,latitude
        const url = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`;

        const res = await fetch(url);
        const data = await res.json();

        if (data && data.routes && data.routes.length > 0) {
            // OSRM geojson returns coordinates as [lng, lat], we need them as [lat, lng] for Leaflet
            const coords = data.routes[0].geometry.coordinates;
            return coords.map((coord) => [coord[1], coord[0]]);
        }
        return []; // No route found
    } catch (err) {
        console.error("Error fetching route:", err);
        return [];
    }
}
