// src/hooks/useWorkerTracking.js
import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { Alert, Linking } from 'react-native';
import useSocket from './useSocket';

/**
 * Streams the worker's location while a booking is active.
 *
 *   const { isTracking, start, stop, lastFix } = useWorkerTracking();
 *   await start(bookingId);
 *   ...
 *   stop();
 */
export const useWorkerTracking = () => {
  const subscriptionRef = useRef(null);
  const lastEmitRef     = useRef(0);
  const bookingIdRef    = useRef(null);

  const [isTracking, setIsTracking] = useState(false);
  const [lastFix, setLastFix]       = useState(null);

  // Pull the socket emitter we built earlier.
  const { updateWorkerLocation, isConnected } = useSocket();

  // Keep a stable ref so we don't restart the watcher when socket reconnects.
  const emitRef = useRef(updateWorkerLocation);
  useEffect(() => { emitRef.current = updateWorkerLocation; }, [updateWorkerLocation]);

  const stop = useCallback(async () => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
    bookingIdRef.current = null;
    setIsTracking(false);
  }, []);

  const start = useCallback(async (bookingId) => {
    if (!bookingId) throw new Error('bookingId required');
    if (subscriptionRef.current) return; // already tracking

    // 1. Foreground permission
    const { status: fgStatus } =
      await Location.requestForegroundPermissionsAsync();
    if (fgStatus !== 'granted') {
      Alert.alert(
        'Location required',
        'Please allow location access so the customer can track you.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ],
      );
      throw new Error('Location permission denied');
    }

    // 2. (Optional) Background permission for long deliveries
    // await Location.requestBackgroundPermissionsAsync();

    // 3. Prime with one fix so the map jumps immediately
    try {
      const first = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = first.coords;
      setLastFix({ latitude, longitude, ts: Date.now() });
      emitRef.current?.(bookingId, latitude, longitude);
    } catch (_) { /* non-fatal */ }

    // 4. Continuous watcher
    bookingIdRef.current = bookingId;
    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 15,   // metres between updates
        timeInterval: 8000,     // ms — whichever fires first
        mayShowUserSettingsDialog: true,
      },
      (loc) => {
        const { latitude, longitude, speed, heading } = loc.coords;
        setLastFix({ latitude, longitude, ts: Date.now() });

        // Client-side throttle: at most 1 emit per 3 s
        const now = Date.now();
        if (now - lastEmitRef.current < 3000) return;
        lastEmitRef.current = now;

        emitRef.current?.(bookingIdRef.current, latitude, longitude, {
          speed,
          heading,
        });
      },
    );

    subscriptionRef.current = sub;
    setIsTracking(true);
  }, []);

  // Cleanup on unmount / logout
  useEffect(() => () => { stop(); }, [stop]);

  return { isTracking, isConnected, start, stop, lastFix };
};

export default useWorkerTracking;