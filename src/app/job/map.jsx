import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  View, Text, TouchableOpacity, Linking, Dimensions, StatusBar,
  ActivityIndicator, Alert, Platform, StyleSheet,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft, Navigation, MapPin, Phone, ChevronRight, User,
  LocateFixed, CornerUpRight, CornerUpLeft, ArrowUp,
} from "lucide-react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";

import jobService from "@/services/jobService";
import { socketService } from "@/services/websocket/socket";
import { useWorkerJob } from "@/hooks/useWorkerJob";
import { useWorkerLocation } from "@/hooks/useWorkerTracking";

const { height } = Dimensions.get("window");

const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  dark: "#1A1A2E",
  success: "#10B981",
  warning: "#F59E0B",
  blue: "#3B82F6",
};

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
const ARRIVAL_THRESHOLD_M = 100;
const REROUTE_EVERY_M = 300;

// ─── Helpers ─────────────────────────────────────────────────────
const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

const decodePolyline = (encoded) => {
  let index = 0, lat = 0, lng = 0;
  const path = [];
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    path.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return path;
};

const getManeuverIcon = (maneuver) => {
  if (!maneuver) return <ArrowUp size={24} color={C.white} />;
  if (maneuver.includes("right")) return <CornerUpRight size={24} color={C.white} />;
  if (maneuver.includes("left")) return <CornerUpLeft size={24} color={C.white} />;
  return <ArrowUp size={24} color={C.white} />;
};

const normalize = (s) => String(s || "pending").trim().replace(/_/g, "-");

// ═══════════════════════════════════════════════════════════════
// Screen
// ═══════════════════════════════════════════════════════════════

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { jobId, latitude, longitude } = useLocalSearchParams();

  // Normalize params
  const normalizedJobId = Array.isArray(jobId) ? jobId[0] : jobId;
  const customerLatitude = Number(Array.isArray(latitude) ? latitude[0] : latitude);
  const customerLongitude = Number(Array.isArray(longitude) ? longitude[0] : longitude);

  // ─── State ───
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [workerPos, setWorkerPos] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);
  const [routeMeta, setRouteMeta] = useState(null);
  const [routeSteps, setRouteSteps] = useState([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [hasArrived, setHasArrived] = useState(false);
  const [isArriving, setIsArriving] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  // ─── Refs ───
  const mapRef = useRef(null);
  const cameraWatchRef = useRef(null);
  const lastRouteAtRef = useRef(null);
  const hasArrivedRef = useRef(false);
  const hasFittedRef = useRef(false);

  // ─── Hook: job status updates from socket ───
  const bookingId = job?.bookingId || null;
  const { jobStatus, updateJobStatus, isConnected } = useWorkerJob(bookingId);
  const currentStatus = normalize(jobStatus || job?.status || "pending");
console.log("jobStatus::",job?.status)
  // ─── Hook: GPS + socket emission (single source of truth) ───
  useWorkerLocation(bookingId, currentStatus);

  // ─── Destination calculation ───
  const destination = useMemo(() => {
    const valid = (lat, lng) =>
      Number.isFinite(lat) && Number.isFinite(lng) &&
      lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 &&
      !(lat === 0 && lng === 0);

    if (valid(customerLatitude, customerLongitude)) {
      return { latitude: customerLatitude, longitude: customerLongitude };
    }
    const lat = Number(job?.Booking?.latitude);
    const lng = Number(job?.Booking?.longitude);
    if (valid(lat, lng)) return { latitude: lat, longitude: lng };
    return null;
  }, [customerLatitude, customerLongitude, job]);

  const initialRegion = useMemo(() => {
    if (workerPos) return { ...workerPos, latitudeDelta: 0.01, longitudeDelta: 0.01 };
    if (destination) return { ...destination, latitudeDelta: 0.02, longitudeDelta: 0.02 };
    return { latitude: 20.5937, longitude: 78.9629, latitudeDelta: 0.05, longitudeDelta: 0.05 };
  }, [workerPos, destination]);

  // ─── Load job ───
  const loadJob = useCallback(async () => {
    if (!normalizedJobId) { setIsLoading(false); return; }
    setIsLoading(true);
    try {
      const res = await jobService.getJobById(normalizedJobId);
      setJob(res?.data || res);
    } catch {
      Alert.alert("Error", "Failed to load job details.");
    } finally {
      setIsLoading(false);
    }
  }, [normalizedJobId]);

  useEffect(() => { loadJob(); }, [loadJob]);

  // ─── Fit map to route (once) ───
  useEffect(() => {
    if (hasFittedRef.current || !workerPos || !destination || routeCoords.length < 2) return;
    hasFittedRef.current = true;
    mapRef.current?.fitToCoordinates([workerPos, destination, ...routeCoords], {
      edgePadding: { top: 120, right: 60, bottom: 350, left: 60 },
      animated: true,
    });
  }, [workerPos, destination, routeCoords]);

  // ─── Fetch route ───
  const fetchRoute = useCallback(async (origin, dest) => {
    if (!GOOGLE_KEY || !origin || !dest) return;
    try {
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.latitude},${origin.longitude}&destination=${dest.latitude},${dest.longitude}&mode=driving&key=${GOOGLE_KEY}`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.status !== "OK" || !json.routes?.length) return;

      const route = json.routes[0];
      const leg = route.legs?.[0];
      const points = route.overview_polyline?.points;
      if (!leg || !points) return;

      const steps = leg.steps.map((s) => ({
        instruction: s.html_instructions.replace(/<[^>]*>?/gm, ""),
        distance: s.distance.text,
        maneuver: s.maneuver,
        endLocation: s.end_location,
      }));

      setRouteSteps(steps);
      setRouteCoords(decodePolyline(points));
      setRouteMeta({ distanceM: leg.distance?.value || 0, durationS: leg.duration?.value || 0 });
      lastRouteAtRef.current = { latitude: origin.latitude, longitude: origin.longitude, ts: Date.now() };
    } catch (err) {
      console.warn("Route fetch error:", err);
    }
  }, []);

  // ─── Arrival handler — sends socket event, not REST ───
  const handleArrival = useCallback(async (position) => {
    if (hasArrivedRef.current || isArriving || !bookingId || !position || !destination) return;

    const dist = haversine(position.latitude, position.longitude, destination.latitude, destination.longitude);
    if (dist > ARRIVAL_THRESHOLD_M) {
      Alert.alert("Not at destination", `You are still ${Math.round(dist)} meters away.`);
      return;
    }

    try {
      setIsArriving(true);
      const ok = await updateJobStatus("arrived");
      if (!ok) throw new Error("Failed to update status.");

      hasArrivedRef.current = true;
      setHasArrived(true);

      // Stop camera watcher
      if (cameraWatchRef.current) {
        cameraWatchRef.current.remove();
        cameraWatchRef.current = null;
      }

      Alert.alert(
        "You have arrived",
        "You're at the customer's location. You can now start the work.",
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (err) {
      hasArrivedRef.current = false;
      setHasArrived(false);
      Alert.alert("Arrival failed", err?.message || "Try again.");
    } finally {
      setIsArriving(false);
    }
  }, [bookingId, isArriving, destination, updateJobStatus, router]);

  // ─── Map camera + route watcher (in addition to useWorkerLocation) ───
  // useWorkerLocation handles socket emission. This watcher ONLY updates:
  //   1. Map camera follow
  //   2. Turn-by-turn step progress
  //   3. Route refetch on drift
  //   4. Arrival detection
  useEffect(() => {
    if (!destination || isLoading || !bookingId) return;
    if (currentStatus !== "on-the-way" && currentStatus !== "arrived") return;

    let cancelled = false;

    const start = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        if (!cancelled) setPermissionDenied(true);
        return;
      }
      if (cancelled) return;
      setPermissionDenied(false);

      try {
        const first = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        if (cancelled) return;
        const pos = { latitude: first.coords.latitude, longitude: first.coords.longitude };
        setWorkerPos(pos);
        await fetchRoute(pos, destination);
      } catch (err) {
        console.warn("Initial GPS error:", err);
      }

      if (cancelled) return;

      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 15, timeInterval: 5000 },
        async (loc) => {
          if (cancelled || hasArrivedRef.current) return;
          const pos = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
          setWorkerPos(pos);

          // Camera follow
          mapRef.current?.animateCamera({ center: pos, zoom: 16 }, { duration: 600 });

          // Arrival check
          const dist = haversine(pos.latitude, pos.longitude, destination.latitude, destination.longitude);
          if (dist <= ARRIVAL_THRESHOLD_M) {
            await handleArrival(pos);
            return;
          }

          // Turn-by-turn step advance
          if (routeSteps.length > 0 && currentStepIndex < routeSteps.length - 1) {
            const step = routeSteps[currentStepIndex];
            const end = { latitude: step.endLocation.lat, longitude: step.endLocation.lng };
            if (haversine(pos.latitude, pos.longitude, end.latitude, end.longitude) < 30) {
              setCurrentStepIndex((prev) => Math.min(prev + 1, routeSteps.length - 1));
            }
          }

          // Reroute if drifted
          const anchor = lastRouteAtRef.current;
          if (!anchor) { await fetchRoute(pos, destination); return; }
          if (haversine(anchor.latitude, anchor.longitude, pos.latitude, pos.longitude) > REROUTE_EVERY_M) {
            await fetchRoute(pos, destination);
          }
        }
      );
      cameraWatchRef.current = sub;
    };

    start();

    return () => {
      cancelled = true;
      if (cameraWatchRef.current) {
        cameraWatchRef.current.remove();
        cameraWatchRef.current = null;
      }
    };
  }, [destination, isLoading, bookingId, currentStatus, fetchRoute, handleArrival, routeSteps, currentStepIndex]);

  // ─── Handlers ───
  const recenterMap = () => {
    if (workerPos) mapRef.current?.animateCamera({ center: workerPos, zoom: 16 }, { duration: 500 });
  };

  const openGoogleMaps = useCallback(() => {
    if (!destination) return;
    const origin = workerPos ? `${workerPos.latitude},${workerPos.longitude}` : "";
    const url = Platform.select({
      ios: `comgooglemaps://?saddr=${origin}&daddr=${destination.latitude},${destination.longitude}&directionsmode=driving`,
      android: `google.navigation:q=${destination.latitude},${destination.longitude}&mode=d`,
    });
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination.latitude},${destination.longitude}&travelmode=driving`);
    });
  }, [destination, workerPos]);

  // ─── Early returns ───
  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={styles.loadingText}>Loading map...</Text>
      </View>
    );
  }

  // ─── Derived ───
  const booking = job?.Booking || {};
  const customerPhone = booking.User?.mobile || "";
  const address = booking.address || "Customer Location";
  const shortAddress = address.split(",")[0];

  const etaText = routeMeta?.durationS ? `${Math.max(1, Math.round(routeMeta.durationS / 60))} min` : "—";
  const distText = routeMeta?.distanceM ? `${(routeMeta.distanceM / 1000).toFixed(1)} km` : "—";
  const activeInstruction = routeSteps[currentStepIndex];

  const headerTitle = hasArrived
    ? "Arrived"
    : currentStatus === "on-the-way"
      ? "Navigating..."
      : currentStatus === "arrived"
        ? "At the location"
        : "Route";

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />

      {/* ─── Header ─── */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={C.white} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{headerTitle}</Text>
          <Text style={styles.headerSub}>
            {distText} • {etaText}
          </Text>
        </View>
        {!isConnected && (
          <View style={styles.connBadge}>
            <Text style={styles.connBadgeText}>OFFLINE</Text>
          </View>
        )}
      </View>

      {/* ─── Turn-by-turn banner ─── */}
      {activeInstruction && !hasArrived && currentStatus === "on-the-way" && (
        <View style={styles.turnBanner}>
          <View style={styles.turnIcon}>{getManeuverIcon(activeInstruction.maneuver)}</View>
          <View style={{ flex: 1 }}>
            <Text style={styles.turnText}>{activeInstruction.instruction}</Text>
            <Text style={styles.turnDist}>in {activeInstruction.distance}</Text>
          </View>
        </View>
      )}

      {/* ─── Map ─── */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={{ flex: 1 }}
          initialRegion={initialRegion}
          showsUserLocation={false}
          showsMyLocationButton={false}
          showsCompass
          toolbarEnabled={false}
          onMapReady={() => setMapReady(true)}
        >
          {destination && (
            <Marker coordinate={destination} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={styles.customerMarker}>
                <MapPin size={20} color={C.white} />
              </View>
            </Marker>
          )}
          {workerPos && (
            <Marker coordinate={workerPos} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={styles.workerMarker}>
                <Navigation size={18} color={C.white} />
              </View>
            </Marker>
          )}
          {routeCoords.length > 1 && (
            <>
              <Polyline coordinates={routeCoords} strokeWidth={8} strokeColor="rgba(255,107,53,0.2)" />
              <Polyline coordinates={routeCoords} strokeWidth={5} strokeColor={C.orange} lineCap="round" />
            </>
          )}
        </MapView>

        <TouchableOpacity onPress={recenterMap} style={styles.recenterBtn}>
          <LocateFixed size={20} color={C.dark} />
        </TouchableOpacity>
      </View>

      {/* ─── Bottom Sheet ─── */}
      <View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16 }]}>
        {permissionDenied && (
          <View style={styles.warningBox}>
            <MapPin size={16} color={C.warning} />
            <Text style={styles.warningText}>Enable location to track your route.</Text>
            <TouchableOpacity onPress={() => Linking.openSettings()}>
              <Text style={styles.warningLink}>OPEN</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.addressRow}>
          <View style={styles.addressIcon}>
            <MapPin size={18} color={C.orange} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.addressTitle} numberOfLines={1}>{shortAddress}</Text>
            <Text style={styles.addressSub} numberOfLines={2}>{address}</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity onPress={openGoogleMaps} style={styles.navBtn}>
            <Navigation size={18} color={C.white} />
            <Text style={styles.navBtnText}>Open in Google Maps</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => (customerPhone ? Linking.openURL(`tel:${customerPhone}`) : Alert.alert("Unavailable"))}
            style={styles.callBtn}
          >
            <Phone size={18} color={C.dark} />
            <Text style={styles.callBtnText}>Call</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => handleArrival(workerPos)}
          disabled={hasArrived || isArriving || !workerPos || !isConnected || currentStatus !== "on-the-way"}
          style={[
            styles.arriveBtn,
            {
              backgroundColor: hasArrived ? C.success : C.dark,
              opacity:
                hasArrived || isArriving || !workerPos || !isConnected || currentStatus !== "on-the-way"
                  ? 0.7
                  : 1,
            },
          ]}
        >
          {isArriving ? (
            <ActivityIndicator color={C.white} />
          ) : (
            <LocateFixed size={18} color={C.white} />
          )}
          <Text style={styles.arriveBtnText}>
            {hasArrived
              ? "Arrived ✓"
              : isArriving
                ? "Marking arrived..."
                : currentStatus !== "on-the-way"
                  ? "Waiting for journey..."
                  : "I've Reached the Location"}
          </Text>
          {!hasArrived && !isArriving && currentStatus === "on-the-way" && (
            <ChevronRight size={18} color={C.orange} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// Styles
// ═══════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: C.bg },
  loadingText: { marginTop: 12, color: C.text2 },

  header: {
    backgroundColor: C.orange,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    zIndex: 10,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  headerTitle: { color: C.white, fontSize: 18, fontWeight: "900" },
  headerSub: { color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 2 },
  connBadge: {
    backgroundColor: "rgba(0,0,0,0.3)",
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  connBadgeText: { color: C.white, fontSize: 10, fontWeight: "800" },

  turnBanner: {
    position: "absolute", top: 110, left: 16, right: 16,
    backgroundColor: C.dark, padding: 16, borderRadius: 16,
    zIndex: 99, elevation: 10,
    flexDirection: "row", alignItems: "center", gap: 12,
    shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  turnIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.orange,
    alignItems: "center", justifyContent: "center",
  },
  turnText: { color: C.white, fontSize: 15, fontWeight: "bold" },
  turnDist: { color: C.orange, fontSize: 13, marginTop: 2, fontWeight: "700" },

  mapContainer: {
    flex: 1, marginHorizontal: 16, marginTop: 16,
    borderRadius: 24, overflow: "hidden",
    shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  customerMarker: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.orange, alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: C.white,
    shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 }, elevation: 6,
  },
  workerMarker: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.blue, alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: C.white,
    shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 }, elevation: 6,
  },
  recenterBtn: {
    position: "absolute", right: 12, bottom: 12,
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.white, alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },

  bottomSheet: {
    backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 20, marginTop: -16,
    shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 }, elevation: 10,
  },
  warningBox: {
    backgroundColor: "#FEF3C7", borderRadius: 12, padding: 12, marginBottom: 12,
    flexDirection: "row", gap: 8, alignItems: "center",
  },
  warningText: { flex: 1, color: "#92400E", fontSize: 12 },
  warningLink: { color: C.orange, fontWeight: "800", fontSize: 12 },

  addressRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: C.bg, padding: 14, borderRadius: 16, marginBottom: 16,
  },
  addressIcon: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: C.orange + "15",
    alignItems: "center", justifyContent: "center",
  },
  addressTitle: { color: C.dark, fontSize: 14, fontWeight: "800" },
  addressSub: { color: C.text2, fontSize: 11, marginTop: 2 },

  actionRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  navBtn: {
    flex: 2, height: 50, borderRadius: 14,
    backgroundColor: C.orange,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    shadowColor: C.orange, shadowOpacity: 0.3, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  navBtnText: { color: C.white, fontSize: 14, fontWeight: "800" },
  callBtn: {
    flex: 1, height: 50, borderRadius: 14,
    backgroundColor: C.bg,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    borderWidth: 1, borderColor: C.border,
  },
  callBtnText: { color: C.dark, fontSize: 13, fontWeight: "700" },

  arriveBtn: {
    height: 54, borderRadius: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    shadowColor: C.dark, shadowOpacity: 0.25, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  arriveBtnText: { color: C.white, fontSize: 16, fontWeight: "800" },
});