// hooks/useWorkerLocation.ts

import { useEffect, useRef } from "react";
import * as Location from "expo-location";
import { socketService } from "@/services/websocket/socket";

type WorkerPosition = {
  latitude: number;
  longitude: number;
};

export const useWorkerLocation = (
  bookingId?: number,
  jobStatus?: string,
  onLocationUpdate?: (position: WorkerPosition) => void
) => {
  const subscriptionRef =
    useRef<Location.LocationSubscription | null>(null);

  const callbackRef = useRef(onLocationUpdate);

  useEffect(() => {
    callbackRef.current = onLocationUpdate;
  }, [onLocationUpdate]);

  useEffect(() => {
    let active = true;

    const startTracking = async () => {
      if (!bookingId || jobStatus !== "on-the-way") return;

      try {
        const permission =
          await Location.requestForegroundPermissionsAsync();

        if (!permission.granted || !active) {
          console.warn("Location permission denied");
          return;
        }

        if (!socketService.isConnected()) {
          console.warn("Socket is not connected.");
          return;
        }

        subscriptionRef.current =
          await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.High,
              timeInterval: 5000,
              distanceInterval: 10,
            },
            async (location) => {
              if (!active) return;

              const {
                latitude,
                longitude,
                speed,
                heading,
              } = location.coords;

              // Update map UI
              callbackRef.current?.({ latitude, longitude });

              // Emit worker location through socket
              if (!socketService.isConnected()) return;

              try {
                await socketService.emit(
                  "worker-location-update",
                  {
                    bookingId: Number(bookingId),
                    latitude,
                    longitude,
                    speed: speed ?? undefined,
                    heading: heading ?? undefined,
                  }
                );
              } catch (error) {
                console.warn("Location emission failed:", error);
              }
            }
          );
      } catch (error) {
        console.warn("Location tracking error:", error);
      }
    };

    startTracking();

    return () => {
      active = false;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, [bookingId, jobStatus]);
};