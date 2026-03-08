"use client";
import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/lib/authProvider";
import { fetchNearbyHospitals } from "@/lib/utils";
import MapLive from "@/components/MapLive";
import { db } from "@/lib/firebase";
import { ref, set, onDisconnect } from "firebase/database";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Activity } from "lucide-react";
import { fetchRoute, calculateDistance } from "@/lib/utils";

export default function DriverPage() {
    const { user, loading, useSupabase } = useAuth();
    const router = useRouter();
    const [position, setPosition] = useState(null);
    const [patientLoc, setPatientLoc] = useState(null);
    const [plannedRoute, setPlannedRoute] = useState([]);
    const [hospitals, setHospitals] = useState([]);
    const [simulating, setSimulating] = useState(false);
    const [error, setError] = useState("");
    const watchIdRef = useRef(null);
    const simIntervalRef = useRef(null);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (!user || (!user.emailVerified && !useSupabase)) return;

        // Firebase Offline Handling
        if (!useSupabase) {
            const driverRef = ref(db, `drivers/${user.uid}`);
            onDisconnect(driverRef).update({ status: "offline" });
        }

        return () => {
            stopTracking();
            if (!useSupabase && user) {
                set(ref(db, `drivers/${user.uid}/status`), "offline").catch(() => { });
            } else if (useSupabase && user) {
                supabase
                    .from("drivers")
                    .update({ status: "offline" })
                    .eq("id", user.uid)
                    .then(() => { });
            }
        };
    }, [user, useSupabase]);

    // Listen for patient location updates
    useEffect(() => {
        if (!user || (!user.emailVerified && !useSupabase)) return;

        let unsubscribeFirebase;
        let supabaseChannel;

        if (useSupabase) {
            supabaseChannel = supabase
                .channel(`driver-patient:${user.uid}`)
                .on("postgres_changes", {
                    event: "UPDATE",
                    schema: "public",
                    table: "drivers",
                    filter: `id=eq.${user.uid}`,
                }, (payload) => {
                    if (payload.new.patientLoc) {
                        setPatientLoc(payload.new.patientLoc);
                    }
                }).subscribe();
        } else {
            import("firebase/database").then(({ ref, onValue }) => {
                const patRef = ref(db, `drivers/${user.uid}/patientLoc`);
                unsubscribeFirebase = onValue(patRef, (snapshot) => {
                    const data = snapshot.val();
                    if (data) setPatientLoc(data);
                });
            });
        }

        return () => {
            if (unsubscribeFirebase) unsubscribeFirebase();
            if (supabaseChannel) supabase.removeChannel(supabaseChannel);
        };
    }, [user, useSupabase]);

    const updateLocation = async (lat, lng, route = null, hospital = null) => {
        const timestamp = new Date().toISOString();
        setPosition({ lat, lng });

        if (useSupabase) {
            const updateData = {
                id: user.uid,
                lat,
                lng,
                timestamp,
                status: "online",
                email: user.email,
            };
            if (route) updateData.route = route;
            if (hospital) updateData.targetHospital = hospital;

            const { error: supError } = await supabase.from("drivers").upsert(updateData);
            if (supError) setError(supError.message);
        } else {
            try {
                const { ref, update } = await import("firebase/database");
                const updateData = {
                    lat,
                    lng,
                    timestamp,
                    status: "online",
                };
                if (route) updateData.route = route;
                if (hospital) updateData.targetHospital = hospital;

                await update(ref(db, `drivers/${user.uid}`), updateData);
            } catch (err) {
                setError(err.message);
            }
        }
    };

    const startRealTracking = () => {
        if (!navigator.geolocation) {
            setError("Geolocation not supported by browser");
            return;
        }
        stopTracking();
        setSimulating(false);

        watchIdRef.current = navigator.geolocation.watchPosition(
            (pos) => {
                updateLocation(pos.coords.latitude, pos.coords.longitude);
                if (hospitals.length === 0) {
                    fetchNearbyHospitals(pos.coords.latitude, pos.coords.longitude).then(
                        setHospitals
                    );
                }
            },
            (err) => setError(err.message),
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
    };

    const startSimulation = async () => {
        if (!patientLoc) {
            setError("Waiting for patient to share location before simulating. Have the patient start tracking.");
            return;
        }
        stopTracking();
        setSimulating(true);
        setError("");

        let currentLat = position ? position.lat : 40.7128; // starting point (fallback)
        let currentLng = position ? position.lng : -74.006;

        try {
            // 1. Fetch route to patient
            const routeToPatient = await fetchRoute(currentLat, currentLng, patientLoc.lat, patientLoc.lng);

            // 2. Fetch hospitals & find closest to patient
            const hospitalsData = await fetchNearbyHospitals(patientLoc.lat, patientLoc.lng);
            setHospitals(hospitalsData);
            let closestHospital = null;
            let routeToHospital = [];

            if (hospitalsData.length > 0) {
                closestHospital = hospitalsData.reduce((prev, curr) => {
                    const prevDist = calculateDistance(patientLoc.lat, patientLoc.lng, prev.lat, prev.lng);
                    const currDist = calculateDistance(patientLoc.lat, patientLoc.lng, curr.lat, curr.lng);
                    return prevDist < currDist ? prev : curr;
                });

                routeToHospital = await fetchRoute(patientLoc.lat, patientLoc.lng, closestHospital.lat, closestHospital.lng);
            }

            const fullRoute = [...routeToPatient, ...routeToHospital];
            if (fullRoute.length === 0) {
                setError("Could not calculate simulation route.");
                setSimulating(false);
                return;
            }

            setPlannedRoute(fullRoute);

            // Move ambulance along the route
            let step = 0;

            const broadcast = () => {
                if (step >= fullRoute.length) {
                    stopTracking(); // Done simulating
                    return;
                }
                const [lat, lng] = fullRoute[step];
                updateLocation(lat, lng, fullRoute, closestHospital);
                step++;
            };

            broadcast(); // Transmit immediately
            simIntervalRef.current = setInterval(broadcast, 1000); // move every 1s
        } catch (err) {
            setError("Simulation error: " + err.message);
            setSimulating(false);
        }
    };

    const stopTracking = () => {
        if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
        if (simIntervalRef.current) clearInterval(simIntervalRef.current);
        watchIdRef.current = null;
        simIntervalRef.current = null;
    };

    if (loading || !user) return <div className="p-10 text-center">Loading...</div>;

    if (!user.emailVerified && !useSupabase) {
        return (
            <div className="p-10 text-center text-red-600 font-semibold bg-red-50 m-4 rounded-lg">
                Please verify your email to access the driver dashboard.
            </div>
        );
    }

    const mapMarkers = hospitals.map((h) => ({
        lat: h.lat,
        lng: h.lng,
        label: h.name,
        type: "hospital",
    }));

    return (
        <div className="flex flex-col h-[calc(100vh-64px)] p-4 max-w-7xl mx-auto w-full gap-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100 gap-4">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Activity className="text-blue-600" /> Driver Dashboard
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Broadcasting as {user.email} (ID:{" "}
                        <span
                            className="font-mono text-xs bg-gray-100 px-1 py-0.5 rounded select-all cursor-pointer hover:bg-gray-200"
                            title="Click to copy full ID"
                            onClick={() => navigator.clipboard.writeText(user.uid)}
                        >
                            {user.uid}
                        </span>)
                    </p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={startRealTracking}
                        className="px-4 py-2 bg-blue-600 text-black rounded-lg shadow disabled:opacity-50 hover:bg-blue-700 transition"
                        disabled={watchIdRef.current !== null && !simulating}
                    >
                        Start GPS
                    </button>
                    <button
                        onClick={startSimulation}
                        className="px-4 py-2 bg-purple-600 text-black rounded-lg shadow disabled:opacity-50 hover:bg-purple-700 transition"
                        disabled={simulating}
                    >
                        Simulate
                    </button>
                    <button
                        onClick={stopTracking}
                        className="px-4 py-2 bg-red-600 text-black rounded-lg shadow hover:bg-red-700 transition"
                    >
                        Stop
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-3 bg-red-50 text-red-600 rounded-lg border border-red-200">
                    {error}
                </div>
            )}

            <div className="flex-grow bg-white rounded-xl shadow-sm border border-gray-100 p-2 overflow-hidden">
                {position ? (
                    <MapLive
                        center={[position.lat, position.lng]}
                        zoom={15}
                        patientPos={patientLoc}
                        markers={[
                            { lat: position.lat, lng: position.lng, label: "Ambulance", type: "ambulance" },
                            ...mapMarkers
                        ]}
                        plannedRoute={plannedRoute}
                    />
                ) : (
                    <div className="h-full w-full flex items-center justify-center text-gray-400 bg-gray-50 rounded-lg">
                        Start tracking to view map
                    </div>
                )}
            </div>
        </div>
    );
}
