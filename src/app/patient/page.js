"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/authProvider";
import MapLive from "@/components/MapLive";
import { db } from "@/lib/firebase";
import { ref, onValue, set } from "firebase/database";
import { supabase } from "@/lib/supabase";
import { calculateDistance } from "@/lib/utils";
import { MapPin, Navigation } from "lucide-react";

export default function PatientPage() {
    const { useSupabase } = useAuth();
    const [driverId, setDriverId] = useState("");
    const [tracking, setTracking] = useState(false);
    const [driverData, setDriverData] = useState(null);
    const [path, setPath] = useState([]);
    const [patientLoc, setPatientLoc] = useState(null);
    const [distance, setDistance] = useState(null);
    const [plannedRoute, setPlannedRoute] = useState([]);
    const [targetHospital, setTargetHospital] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        // Get patient location once
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => setPatientLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                () => console.warn("Patient denied geolocation")
            );
        }
    }, []);

    useEffect(() => {
        const safeDriverId = driverId.trim();
        if (!tracking || !safeDriverId) return;

        let unsubscribeFirebase;
        let supabaseChannel;

        if (useSupabase) {
            const fetchInitial = async () => {
                const { data } = await supabase
                    .from("drivers")
                    .select("*")
                    .eq("id", safeDriverId)
                    .single();
                if (data) {
                    updateDriverState(data.lat, data.lng, data.status, data.route, data.targetHospital);
                } else {
                    setError("Waiting for driver to broadcast location...");
                }
            };
            fetchInitial();

            supabaseChannel = supabase
                .channel(`driver:${safeDriverId}`)
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "drivers",
                        filter: `id=eq.${safeDriverId}`,
                    },
                    (payload) => {
                        const row = payload.new;
                        if (row) updateDriverState(row.lat, row.lng, row.status, row.route, row.targetHospital);
                    }
                )
                .subscribe();
        } else {
            const driverRef = ref(db, `drivers/${safeDriverId}`);
            unsubscribeFirebase = onValue(driverRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    updateDriverState(data.lat, data.lng, data.status, data.route, data.targetHospital);
                } else {
                    setDriverData(null);
                    setError("Waiting for driver to broadcast location...");
                }
            }, (error) => {
                setError(`Firebase Error: ${error.message}`);
                console.error(error);
            });
        }

        return () => {
            if (unsubscribeFirebase) unsubscribeFirebase();
            if (supabaseChannel) supabase.removeChannel(supabaseChannel);
        };
    }, [tracking, driverId, useSupabase]);

    const updateDriverState = (lat, lng, status, route, hospital) => {
        if (status === "offline") {
            setError("Driver is currently offline");
            return;
        }
        if (lat === null || lng === null || lat === undefined || lng === undefined) {
            setError("Waiting for driver to broadcast location...");
            return;
        }

        setError("");
        setDriverData({ lat, lng });
        setPath((prev) => [...prev, [lat, lng]]);
        if (route) setPlannedRoute(route);
        if (hospital) setTargetHospital(hospital);

        // Calculate distance if patient has location
        if (patientLoc) {
            const dist = calculateDistance(patientLoc.lat, patientLoc.lng, lat, lng);
            setDistance(dist.toFixed(2));
        }
    };

    const handleTrackSubmit = async (e) => {
        e.preventDefault();
        const safeDriverId = driverId.trim();
        if (!safeDriverId) return;
        setPath([]);
        setPlannedRoute([]);
        setTargetHospital(null);
        setTracking(true);
        setDriverData(null);
        setError("");

        // Upload patient location to driver so they can route to us
        if (patientLoc) {
            if (useSupabase) {
                await supabase.from("drivers").update({ patientLoc: patientLoc }).eq("id", safeDriverId);
            } else {
                set(ref(db, `drivers/${safeDriverId}/patientLoc`), patientLoc).catch(console.error);
            }
        }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-64px)] p-4 max-w-7xl mx-auto w-full gap-4">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Navigation className="text-blue-600" /> Track Ambulance
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Enter the driver's ID to subscribe to real-time coordinates.</p>
                </div>

                <form onSubmit={handleTrackSubmit} className="flex gap-2 w-full md:w-auto">
                    <input
                        type="text"
                        className="flex-grow md:w-64 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Driver ID (e.g. UID)"
                        value={driverId}
                        onChange={(e) => setDriverId(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="px-6 py-2 bg-blue-600 text-black font-medium rounded-lg shadow hover:bg-blue-700 transition whitespace-nowrap"
                    >
                        Track
                    </button>
                </form>
            </div>

            {(error || driverData || distance) && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {error && (
                        <div className="col-span-full p-3 bg-red-50 text-red-600 rounded-lg border border-red-200">
                            {error}
                        </div>
                    )}
                    {driverData && (
                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex flex-col">
                            <span className="text-sm text-blue-600 font-medium">Ambulance GPS</span>
                            <span className="text-lg font-bold text-gray-900 mt-1 font-mono text-sm leading-tight">
                                {driverData.lat.toFixed(5)}<br />{driverData.lng.toFixed(5)}
                            </span>
                        </div>
                    )}
                    {distance && (
                        <div className="bg-green-50 p-4 rounded-xl border border-green-100 flex flex-col">
                            <span className="text-sm text-green-600 font-medium">Distance</span>
                            <span className="text-2xl font-bold text-gray-900 mt-1">
                                {distance} km
                            </span>
                        </div>
                    )}
                    {patientLoc && (
                        <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 flex flex-col">
                            <span className="text-sm text-purple-600 font-medium">Your Location</span>
                            <span className="text-lg font-bold text-gray-900 mt-1 font-mono text-sm leading-tight">
                                {patientLoc.lat.toFixed(5)}<br />{patientLoc.lng.toFixed(5)}
                            </span>
                        </div>
                    )}
                </div>
            )}

            <div className="flex-grow bg-white rounded-xl shadow-sm border border-gray-100 p-2 overflow-hidden relative">
                {driverData ? (
                    <MapLive
                        center={[driverData.lat, driverData.lng]}
                        zoom={14}
                        patientPos={patientLoc}
                        markers={[
                            { lat: driverData.lat, lng: driverData.lng, label: "Ambulance", type: "ambulance" },
                            ...(targetHospital ? [{ lat: targetHospital.lat, lng: targetHospital.lng, label: targetHospital.name || "Target Hospital", type: "hospital" }] : [])
                        ]}
                        path={path}
                        plannedRoute={plannedRoute}
                    />
                ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center text-gray-400 bg-gray-50 rounded-lg space-y-3">
                        <MapPin className="w-12 h-12 text-gray-300" />
                        <p>Enter a driver ID to begin tracking</p>
                    </div>
                )}
            </div>
        </div>
    );
}
