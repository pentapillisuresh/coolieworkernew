import React, {useState,useEffect,useRef,useCallback,useMemo} from "react";

import {View,Text,TouchableOpacity,Linking,Dimensions,StatusBar,ActivityIndicator,Alert,Platform} from "react-native";

import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {ArrowLeft,Navigation,MapPin,Phone,ChevronRight,Home,User,LocateFixed} from "lucide-react-native";

import MapView, {Marker,Polyline,PROVIDER_GOOGLE} from "react-native-maps";

import * as Location from "expo-location";

import jobService from "@/services/jobService";
import useSocket from "@/hooks/useSocket";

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

const GOOGLE_KEY =
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
  "AIzaSyC3MxW6PXeGxkCDCg-d4-_97hUEB8uS91w";
  if (!GOOGLE_KEY) {
    console.warn("EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is missing");
  }
const ARRIVAL_THRESHOLD_M = 100;
const EMIT_THROTTLE_MS = 3000;
const REROUTE_EVERY_M = 300;

/* ============================================================
   Helpers
============================================================ */

const haversine = (
  lat1,
  lon1,
  lat2,
  lon2
) => {
  const R = 6371000;

  const toRad = (degrees) =>
    (degrees * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return (
    2 *
    R *
    Math.asin(Math.sqrt(a))
  );
};

/* Google encoded polyline decoder */
const decodePolyline = (encoded) => {
  let index = 0;
  let lat = 0;
  let lng = 0;

  const path = [];

  while (index < encoded.length) {
    let b;
    let shift = 0;
    let result = 0;

    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    lat +=
      result & 1
        ? ~(result >> 1)
        : result >> 1;

    shift = 0;
    result = 0;

    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    lng +=
      result & 1
        ? ~(result >> 1)
        : result >> 1;

    path.push({
      latitude: lat / 1e5,
      longitude: lng / 1e5,
    });
  }

  return path;
};

/* ============================================================
   Screen
============================================================ */

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    jobId,
    latitude,
    longitude,
  } = useLocalSearchParams();

  const { updateWorkerLocation } =
    useSocket();

  /* ----------------------------------------------------------
     Normalize route params
  ---------------------------------------------------------- */

  const normalizedJobId = Array.isArray(jobId)
    ? jobId[0]
    : jobId;

  const customerLatitude = Number(
    Array.isArray(latitude)
      ? latitude[0]
      : latitude
  );

  const customerLongitude = Number(
    Array.isArray(longitude)
      ? longitude[0]
      : longitude
  );

  console.log("=================================");
  console.log("MAP SCREEN");
  console.log("JOB ID:", normalizedJobId);
  console.log(
    "CUSTOMER LATITUDE:",
    customerLatitude
  );
  console.log(
    "CUSTOMER LONGITUDE:",
    customerLongitude
  );
  console.log("=================================");

  /* ----------------------------------------------------------
     State
  ---------------------------------------------------------- */

  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] =
    useState(true);

  const [workerPos, setWorkerPos] =
    useState(null);

  const [routeCoords, setRouteCoords] =
    useState([]);

  const [routeMeta, setRouteMeta] =
    useState(null);

  const [hasArrived, setHasArrived] =
    useState(false);

  const [permissionDenied, setPermissionDenied] =
    useState(false);

  const [isArriving, setIsArriving] =
    useState(false);

  /* ----------------------------------------------------------
     Refs
  ---------------------------------------------------------- */

  const mapRef = useRef(null);

  const watchSubRef = useRef(null);

  const lastEmitRef = useRef(0);

  const lastRouteAtRef = useRef(null);

  const hasArrivedRef = useRef(false);

  /* ==========================================================
     Destination
  ========================================================== */

  const destination = useMemo(() => {
    /*
      Prefer the coordinates passed from JobDetails.

      This avoids depending on the job API response just
      to know where the customer is.
    */

    if (
      Number.isFinite(customerLatitude) &&
      Number.isFinite(customerLongitude)
    ) {
      return {
        latitude: customerLatitude,
        longitude: customerLongitude,
      };
    }

    /*
      Fallback to the Booking object.
    */

    const lat = Number(
      job?.Booking?.latitude
    );

    const lng = Number(
      job?.Booking?.longitude
    );

    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng)
    ) {
      return {
        latitude: lat,
        longitude: lng,
      };
    }

    return null;
  }, [
    customerLatitude,
    customerLongitude,
    job,
  ]);

  /* ==========================================================
     Load Job
  ========================================================== */

  const loadJob = useCallback(async () => {
    if (!normalizedJobId) {
      console.warn(
        "MapScreen: jobId is missing"
      );

      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      console.log(
        "Loading job:",
        normalizedJobId
      );

      const response =
        await jobService.getJobById(
          normalizedJobId
        );

      const jobData =
        response?.data || response;

      console.log(
        "Map job loaded:",
        jobData
      );

      setJob(jobData);
    } catch (error) {
      console.error(
        "Load job error:",
        error
      );

      Alert.alert(
        "Error",
        "Failed to load job details."
      );
    } finally {
      setIsLoading(false);
    }
  }, [normalizedJobId]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  /* ==========================================================
     Fetch Google Route
  ========================================================== */

  const fetchRoute = useCallback(
    async (origin, dest) => {
      console.log("origin::",origin);
      console.log("dest::",dest);
      if (!GOOGLE_KEY) {
        console.warn(
          "Missing EXPO_PUBLIC_GOOGLE_MAPS_API_KEY"
        );
        return;
      }

      try {
        const url =
          "https://maps.googleapis.com/maps/api/directions/json" +
          `?origin=${origin.latitude},${origin.longitude}` +
          `&destination=${dest.latitude},${dest.longitude}` +
          `&mode=driving` +
          `&key=${GOOGLE_KEY}`;

        const response = await fetch(url);

        const json =
          await response.json();

        if (
          json.status !== "OK" ||
          !json.routes?.length
        ) {
          console.warn(
            "Google Directions error:",
            json.status,
            json.error_message
          );

          return;
        }

        const route =
          json.routes[0];

        const leg =
          route.legs?.[0];

        if (!leg) {
          return;
        }

        const points =
          route.overview_polyline?.points;

        if (!points) {
          return;
        }

        const decoded =
          decodePolyline(points);

        setRouteCoords(decoded);

        setRouteMeta({
          distanceM:
            leg.distance?.value || 0,

          durationS:
            leg.duration?.value || 0,
        });

        lastRouteAtRef.current = {
          latitude: origin.latitude,
          longitude: origin.longitude,
          ts: Date.now(),
        };
      } catch (error) {
        console.error(
          "Route fetch error:",
          error
        );
      }
    },
    []
  );

  /* ==========================================================
     ARRIVAL
  ========================================================== */

  const handleArrival = useCallback(
    async (position) => {
      if (
        hasArrivedRef.current ||
        isArriving
      ) {
        return;
      }

      if (!normalizedJobId) {
        Alert.alert(
          "Error",
          "Job ID is missing."
        );

        return;
      }

      if (!position) {
        Alert.alert(
          "Location unavailable",
          "Unable to get your current location."
        );

        return;
      }

      const workerLatitude =
        Number(position.latitude);

      const workerLongitude =
        Number(position.longitude);

      if (
        !Number.isFinite(workerLatitude) ||
        !Number.isFinite(workerLongitude)
      ) {
        Alert.alert(
          "Location error",
          "Invalid worker coordinates."
        );

        return;
      }

      try {
        setIsArriving(true);

        /*
         * IMPORTANT:
         *
         * These are the WORKER's coordinates.
         *
         * Do NOT send customerLatitude/customerLongitude
         * here.
         */

        console.log(
          "Arriving at location:",
          {
            jobId: normalizedJobId,
            latitude: workerLatitude,
            longitude: workerLongitude,
          }
        );

        await jobService.arriveAtLocation(
          normalizedJobId,
          {
            latitude: workerLatitude,
            longitude: workerLongitude,
          }
        );

        /*
         * Mark arrived only after backend succeeds.
         */

        hasArrivedRef.current = true;

        setHasArrived(true);

        /*
         * Stop GPS watcher.
         */

        if (watchSubRef.current) {
          watchSubRef.current.remove();
          watchSubRef.current = null;
        }

        Alert.alert(
          "You have arrived",
          "You're at the customer's location. You can now start the job.",
          [
            {
              text: "OK",
              onPress: () => {
                router.back();
              },
            },
          ]
        );
      } catch (error) {
        console.error(
          "Arrive API error:",
          error
        );

        hasArrivedRef.current = false;

        setHasArrived(false);

        Alert.alert(
          "Arrival failed",
          error?.message ||
            "Could not mark you as arrived. Please try again."
        );
      } finally {
        setIsArriving(false);
      }
    },
    [
      normalizedJobId,
      isArriving,
      router,
    ]
  );

  /* ==========================================================
     LIVE GPS TRACKING
  ========================================================== */

  useEffect(() => {
    if (
      !destination ||
      isLoading ||
      !normalizedJobId
    ) {
      return;
    }

    let cancelled = false;

    const startTracking = async () => {
      try {
        /* ----------------------------------------------------
           Permission
        ---------------------------------------------------- */

        const {
          status,
        } =
          await Location.requestForegroundPermissionsAsync();

        if (status !== "granted") {
          if (!cancelled) {
            setPermissionDenied(true);

            Alert.alert(
              "Location required",
              "Enable location to track your route to the customer.",
              [
                {
                  text: "Cancel",
                  style: "cancel",
                },
                {
                  text: "Open Settings",
                  onPress: () =>
                    Linking.openSettings(),
                },
              ]
            );
          }

          return;
        }

        if (cancelled) {
          return;
        }

        setPermissionDenied(false);

        /* ----------------------------------------------------
           First location
        ---------------------------------------------------- */

        try {
          const first =
            await Location.getCurrentPositionAsync(
              {
                accuracy:
                  Location.Accuracy.High,
              }
            );

          if (cancelled) {
            return;
          }

          const position = {
            latitude:
              first.coords.latitude,

            longitude:
              first.coords.longitude,
          };

          setWorkerPos(position);

          await fetchRoute(
            position,
            destination
          );

          /*
           * Check arrival immediately.
           */

          const distance =
            haversine(
              position.latitude,
              position.longitude,
              destination.latitude,
              destination.longitude
            );

          if (
            distance <=
            ARRIVAL_THRESHOLD_M
          ) {
            await handleArrival(
              position
            );

            return;
          }
        } catch (error) {
          console.warn(
            "Initial location error:",
            error
          );
        }

        if (cancelled) {
          return;
        }

        /* ----------------------------------------------------
           Continuous tracking
        ---------------------------------------------------- */

        const subscription =
          await Location.watchPositionAsync(
            {
              accuracy:
                Location.Accuracy.High,

              distanceInterval: 15,

              timeInterval: 8000,

              mayShowUserSettingsDialog:
                true,
            },

            async (location) => {
              if (
                cancelled ||
                hasArrivedRef.current
              ) {
                return;
              }

              const position = {
                latitude:
                  location.coords
                    .latitude,

                longitude:
                  location.coords
                    .longitude,
              };

              setWorkerPos(position);

              /* ----------------------------------------------
                 Move camera
              ---------------------------------------------- */

              mapRef.current?.animateCamera(
                {
                  center: position,
                  zoom: 16,
                },
                {
                  duration: 600,
                }
              );

              /* ----------------------------------------------
                 Distance to customer
              ---------------------------------------------- */

              const distance =
                haversine(
                  position.latitude,
                  position.longitude,
                  destination.latitude,
                  destination.longitude
                );

              console.log(
                "Distance to customer:",
                Math.round(distance),
                "meters"
              );

              /* ----------------------------------------------
                 Arrival
              ---------------------------------------------- */

              if (
                distance <=
                ARRIVAL_THRESHOLD_M
              ) {
                await handleArrival(
                  position
                );

                return;
              }

              /* ----------------------------------------------
                 Socket location update
              ---------------------------------------------- */

              const now = Date.now();

              if (
                now -
                  lastEmitRef.current >=
                EMIT_THROTTLE_MS
              ) {
                lastEmitRef.current =
                  now;

                try {
                  updateWorkerLocation?.(
                    normalizedJobId,

                    position.latitude,

                    position.longitude,

                    {
                      speed:
                        location.coords
                          .speed,

                      heading:
                        location.coords
                          .heading,
                    }
                  );
                } catch (error) {
                  console.warn(
                    "Socket location update failed:",
                    error
                  );
                }
              }

              /* ----------------------------------------------
                 Reroute
              ---------------------------------------------- */

              const anchor =
                lastRouteAtRef.current;

              if (!anchor) {
                await fetchRoute(
                  position,
                  destination
                );

                return;
              }

              const drift =
                haversine(
                  anchor.latitude,
                  anchor.longitude,
                  position.latitude,
                  position.longitude
                );

              if (
                drift >
                REROUTE_EVERY_M
              ) {
                await fetchRoute(
                  position,
                  destination
                );
              }
            }
          );

        watchSubRef.current =
          subscription;
      } catch (error) {
        console.error(
          "GPS tracking error:",
          error
        );
      }
    };

    startTracking();

    /* --------------------------------------------------------
       Cleanup
    -------------------------------------------------------- */

    return () => {
      cancelled = true;

      if (watchSubRef.current) {
        watchSubRef.current.remove();
        watchSubRef.current = null;
      }
    };
  }, [
    destination,
    isLoading,
    normalizedJobId,
    fetchRoute,
    handleArrival,
    updateWorkerLocation,
  ]);

  /* ==========================================================
     Fit map
  ========================================================== */

  useEffect(() => {
    if (
      !workerPos ||
      !destination
    ) {
      return;
    }

    const timer = setTimeout(() => {
      mapRef.current?.fitToCoordinates(
        [
          workerPos,
          destination,
          ...routeCoords,
        ],
        {
          edgePadding: {
            top: 80,
            right: 60,
            bottom: 320,
            left: 60,
          },

          animated: true,
        }
      );
    }, 400);

    return () =>
      clearTimeout(timer);
  }, [
    workerPos,
    destination,
    routeCoords,
  ]);

  /* ==========================================================
     Open Google Maps
  ========================================================== */

  const openGoogleMaps =
    useCallback(() => {
      if (!destination) {
        Alert.alert(
          "Location unavailable",
          "Customer location is not available."
        );

        return;
      }

      const {
        latitude: destinationLat,
        longitude: destinationLng,
      } = destination;

      const origin =
        workerPos
          ? `${workerPos.latitude},${workerPos.longitude}`
          : "";

      const url =
        Platform.select({
          ios:
            `comgooglemaps://?` +
            `saddr=${origin}` +
            `&daddr=${destinationLat},${destinationLng}` +
            `&directionsmode=driving`,

          android:
            `google.navigation:q=` +
            `${destinationLat},${destinationLng}` +
            `&mode=d`,
        });

      Linking.openURL(url).catch(
        () => {
          const fallback =
            `https://www.google.com/maps/dir/?api=1` +
            `&origin=${origin}` +
            `&destination=${destinationLat},${destinationLng}` +
            `&travelmode=driving`;

          Linking.openURL(
            fallback
          );
        }
      );
    }, [destination, workerPos]);

  /* ==========================================================
     Recenter
  ========================================================== */

  const recenterMap = () => {
    if (!workerPos) {
      return;
    }

    mapRef.current?.animateCamera(
      {
        center: workerPos,
        zoom: 16,
      },
      {
        duration: 500,
      }
    );
  };

  /* ==========================================================
     Loading
  ========================================================== */

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator
          size="large"
          color={C.orange}
        />

        <Text
          style={{
            color: C.text2,
            marginTop: 12,
          }}
        >
          Loading map...
        </Text>
      </View>
    );
  }

  /* ==========================================================
     Booking data
  ========================================================== */

  const booking =
    job?.Booking || {};

  const customer =
    booking.User || {};

  const customerPhone =
    customer.mobile || "";

  const address =
    booking.address ||
    "Customer Location";

  const shortAddress =
    address.split(",")[0] ||
    "Customer Location";

  const etaText =
    routeMeta?.durationS
      ? `${Math.max(
          1,
          Math.round(
            routeMeta.durationS / 60
          )
        )} min`
      : booking.estimatedTime ||
        "—";

  const distText =
    routeMeta?.distanceM
      ? `${(
          routeMeta.distanceM / 1000
        ).toFixed(1)} km`
      : booking.distance ||
        "—";

  const initialRegion =
    destination
      ? {
          ...destination,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }
      : {
          latitude: 20.5937,
          longitude: 78.9629,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        };

  /* ==========================================================
     Render
  ========================================================== */

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: C.bg,
      }}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={C.orange}
      />

      {/* ======================================================
          HEADER
      ====================================================== */}

      <View
        style={{
          backgroundColor: C.orange,
          paddingTop:
            insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 20,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          zIndex: 10,
        }}
      >
        <TouchableOpacity
          onPress={() =>
            router.back()
          }
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor:
              "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 8,
          }}
        >
          <ArrowLeft
            size={20}
            color={C.white}
          />
        </TouchableOpacity>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor:
                "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LocateFixed
              size={22}
              color={C.white}
            />
          </View>

          <View
            style={{
              flex: 1,
            }}
          >
            <Text
              style={{
                color: C.white,
                fontSize: 18,
                fontWeight: "900",
              }}
            >
              {hasArrived
                ? "You have arrived"
                : "Navigate to Location"}
            </Text>

            <Text
              style={{
                color:
                  "rgba(255,255,255,0.7)",
                fontSize: 12,
              }}
            >
              {distText} • {etaText}
            </Text>
          </View>
        </View>
      </View>

      {/* ======================================================
          MAP
      ====================================================== */}

      <View
        style={{
          height: height * 0.45,
          marginHorizontal: 16,
          marginTop: 16,
          borderRadius: 20,
          overflow: "hidden",
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: {
            width: 0,
            height: 4,
          },
          elevation: 6,
        }}
      >
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={{
            flex: 1,
          }}
          initialRegion={initialRegion}
          showsUserLocation={false}
          showsMyLocationButton={false}
          toolbarEnabled={false}
        >
          {/* CUSTOMER MARKER */}

          {destination && (
            <Marker
              coordinate={
                destination
              }
              anchor={{
                x: 0.5,
                y: 0.5,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor:
                    C.orange,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 3,
                  borderColor:
                    C.white,
                }}
              >
                <Home
                  size={20}
                  color={C.white}
                />
              </View>
            </Marker>
          )}

          {/* WORKER MARKER */}

          {workerPos && (
            <Marker
              coordinate={
                workerPos
              }
              anchor={{
                x: 0.5,
                y: 0.5,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor:
                    C.blue,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 3,
                  borderColor:
                    C.white,
                }}
              >
                <User
                  size={18}
                  color={C.white}
                />
              </View>
            </Marker>
          )}

          {/* ROUTE */}

          {routeCoords.length >
            1 && (
            <>
              <Polyline
                coordinates={
                  routeCoords
                }
                strokeWidth={7}
                strokeColor="rgba(255,107,53,0.18)"
              />

              <Polyline
                coordinates={
                  routeCoords
                }
                strokeWidth={4}
                strokeColor={
                  C.orange
                }
                lineCap="round"
                lineJoin="round"
              />
            </>
          )}
        </MapView>

        {/* RECENTER */}

        <TouchableOpacity
          onPress={recenterMap}
          style={{
            position: "absolute",
            right: 12,
            bottom: 12,
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor:
              C.white,
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#000",
            shadowOpacity: 0.15,
            shadowRadius: 8,
            shadowOffset: {
              width: 0,
              height: 2,
            },
            elevation: 4,
          }}
        >
          <LocateFixed
            size={20}
            color={C.dark}
          />
        </TouchableOpacity>

        {/* LIVE */}

        {!hasArrived &&
          workerPos && (
            <View
              style={{
                position: "absolute",
                left: 12,
                top: 12,
                backgroundColor:
                  "rgba(16,185,129,0.95)",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 20,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor:
                    C.white,
                }}
              />

              <Text
                style={{
                  color: C.white,
                  fontSize: 10,
                  fontWeight: "800",
                }}
              >
                LIVE
              </Text>
            </View>
          )}

        {/* META */}

        <View
          style={{
            position: "absolute",
            bottom: 12,
            left: 12,
            backgroundColor:
              "rgba(255,255,255,0.95)",
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 8,
            flexDirection: "row",
            gap: 14,
          }}
        >
          <View
            style={{
              alignItems: "center",
            }}
          >
            <Text
              style={{
                color: C.dark,
                fontSize: 14,
                fontWeight: "900",
              }}
            >
              {etaText}
            </Text>

            <Text
              style={{
                color: C.text2,
                fontSize: 8,
              }}
            >
              Estimated
            </Text>
          </View>

          <View
            style={{
              width: 1,
              backgroundColor:
                C.border,
            }}
          />

          <View
            style={{
              alignItems: "center",
            }}
          >
            <Text
              style={{
                color: C.dark,
                fontSize: 14,
                fontWeight: "900",
              }}
            >
              {distText}
            </Text>

            <Text
              style={{
                color: C.text2,
                fontSize: 8,
              }}
            >
              Distance
            </Text>
          </View>
        </View>
      </View>

      {/* ======================================================
          BOTTOM SHEET
      ====================================================== */}

      <View
        style={{
          flex: 1,
          backgroundColor:
            C.white,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          padding: 20,
          paddingBottom:
            insets.bottom + 16,
          marginTop: -10,
          shadowColor: "#000",
          shadowOpacity: 0.06,
          shadowRadius: 20,
          shadowOffset: {
            width: 0,
            height: -4,
          },
          elevation: 10,
        }}
      >
        {/* PERMISSION WARNING */}

        {permissionDenied && (
          <View
            style={{
              backgroundColor:
                "#FEF3C7",
              borderRadius: 12,
              padding: 12,
              marginBottom: 12,
              flexDirection: "row",
              gap: 8,
              alignItems: "center",
            }}
          >
            <MapPin
              size={16}
              color={C.warning}
            />

            <Text
              style={{
                flex: 1,
                color: "#92400E",
                fontSize: 12,
              }}
            >
              Location permission denied.
              Enable it in Settings to
              see live tracking.
            </Text>

            <TouchableOpacity
              onPress={() =>
                Linking.openSettings()
              }
            >
              <Text
                style={{
                  color: C.orange,
                  fontWeight: "800",
                  fontSize: 12,
                }}
              >
                OPEN
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ADDRESS */}

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
            backgroundColor: C.bg,
            padding: 14,
            borderRadius: 14,
          }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor:
                C.orange + "15",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MapPin
              size={18}
              color={C.orange}
            />
          </View>

          <View
            style={{
              flex: 1,
            }}
          >
            <Text
              style={{
                color: C.dark,
                fontSize: 14,
                fontWeight: "800",
              }}
              numberOfLines={1}
            >
              {shortAddress}
            </Text>

            <Text
              style={{
                color: C.text2,
                fontSize: 11,
                marginTop: 1,
              }}
              numberOfLines={2}
            >
              {address}
            </Text>
          </View>
        </View>

        {/* GOOGLE MAP + CALL */}

        <View
          style={{
            flexDirection: "row",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <TouchableOpacity
            onPress={
              openGoogleMaps
            }
            style={{
              flex: 2,
              height: 48,
              borderRadius: 14,
              backgroundColor:
                C.orange,
              flexDirection: "row",
              alignItems: "center",
              justifyContent:
                "center",
              gap: 8,
              shadowColor:
                C.orange,
              shadowOpacity: 0.25,
              shadowRadius: 12,
              shadowOffset: {
                width: 0,
                height: 4,
              },
              elevation: 6,
            }}
          >
            <Navigation
              size={18}
              color={C.white}
            />

            <Text
              style={{
                color: C.white,
                fontSize: 14,
                fontWeight: "800",
              }}
            >
              Open in Google Maps
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              if (!customerPhone) {
                Alert.alert(
                  "Phone unavailable",
                  "Customer phone number is not available."
                );

                return;
              }

              Linking.openURL(
                `tel:${customerPhone}`
              );
            }}
            style={{
              flex: 1,
              height: 48,
              borderRadius: 14,
              backgroundColor:
                C.bg,
              alignItems: "center",
              justifyContent:
                "center",
              flexDirection: "row",
              gap: 6,
              borderWidth: 1,
              borderColor:
                C.border,
            }}
          >
            <Phone
              size={18}
              color={C.dark}
            />

            <Text
              style={{
                color: C.dark,
                fontSize: 12,
                fontWeight: "700",
              }}
            >
              Call
            </Text>
          </TouchableOpacity>
        </View>

        {/* ARRIVAL BUTTON */}

        <TouchableOpacity
          onPress={() =>
            handleArrival(
              workerPos
            )
          }
          disabled={
            hasArrived ||
            isArriving ||
            !workerPos
          }
          style={{
            backgroundColor:
              hasArrived
                ? C.success
                : C.dark,

            height: 50,

            borderRadius: 14,

            flexDirection: "row",

            alignItems: "center",

            justifyContent:
              "center",

            gap: 8,

            shadowColor: C.dark,

            shadowOpacity: 0.2,

            shadowRadius: 10,

            shadowOffset: {
              width: 0,
              height: 4,
            },

            elevation: 6,

            opacity:
              hasArrived ||
              isArriving ||
              !workerPos
                ? 0.7
                : 1,
          }}
        >
          {isArriving ? (
            <ActivityIndicator
              size="small"
              color={C.white}
            />
          ) : (
            <LocateFixed
              size={18}
              color={C.white}
            />
          )}

          <Text
            style={{
              color: C.white,
              fontSize: 15,
              fontWeight: "800",
            }}
          >
            {hasArrived
              ? "Arrived ✓"
              : isArriving
              ? "Marking Arrived..."
              : "I've Reached the Location"}
          </Text>

          {!hasArrived &&
            !isArriving && (
              <ChevronRight
                size={18}
                color={C.orange}
                strokeWidth={2.5}
              />
            )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
