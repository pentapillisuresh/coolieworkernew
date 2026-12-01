
// src/hooks/useSocket.js

import {useCallback,useEffect,useRef,useState} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import io from "socket.io-client";
import "react-native-url-polyfill/auto";

import useAppStore from "../store/useAppStore";

// Use your actual backend URL.
// If your backend uses HTTPS, use https:// rather than ws://.
const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL ||
  "https://api.coolieglobal.com";

export const useSocket = () => {
  const socketRef = useRef(null);
  const mountedRef = useRef(true);
  const joinedBookingsRef = useRef(new Set());

  const [isConnected, setIsConnected] = useState(false);
  const [lastUserLocation, setLastUserLocation] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [latestJobStatus, setLatestJobStatus] = useState(null);

  const userId = useAppStore((s) => s.user?.id);
  const setActiveJob = useAppStore((s) => s.setActiveJob);
  const fetchUnreadCount = useAppStore((s) => s.fetchUnreadCount);

  // ─────────────────────────────────────────────
  // SOCKET CONNECTION
  // ─────────────────────────────────────────────

  useEffect(() => {
    if (!userId) return;

    mountedRef.current = true;
    let cancelled = false;

    const connectSocket = async () => {
      try {
        const token = await AsyncStorage.getItem("authToken");

        if (!token || cancelled) return;

        const socket = io(SOCKET_URL, {
          auth: { token },
          transports: ["websocket", "polling"],
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 8000,
          timeout: 20000,
        });

        if (cancelled) {
          socket.disconnect();
          return;
        }

        socketRef.current = socket;

        // ─────────────────────────────────────
        // CONNECTION EVENTS
        // ─────────────────────────────────────

        socket.on("connect", () => {
          console.log("SOCKET CONNECTED:", socket.id);

          if (!mountedRef.current) return;

          setIsConnected(true);

          // Rejoin active booking rooms after reconnection
          joinedBookingsRef.current.forEach((bookingId) => {
            socket.emit("join-booking", { bookingId });
          });
        });

        socket.on("disconnect", (reason) => {
          console.log("SOCKET DISCONNECTED:", reason);

          if (mountedRef.current) {
            setIsConnected(false);
          }
        });

        socket.on("connect_error", async (error) => {
          console.warn("SOCKET CONNECTION ERROR:", error.message);

          if (mountedRef.current) {
            setIsConnected(false);
          }

          if (
            error.message === "Invalid token" ||
            error.message === "User not found"
          ) {
            await AsyncStorage.removeItem("authToken");
          }
        });

        // ─────────────────────────────────────
        // NEW JOB ASSIGNED
        // ─────────────────────────────────────

        socket.on("new-job-assigned", (data) => {
          console.log("NEW JOB ASSIGNED:", data);

          setActiveJob?.({
            bookingId: data.bookingId,
            ...data.jobData,
          });

          // Join this booking to receive its updates
          joinedBookingsRef.current.add(Number(data.bookingId));

          socket.emit("join-booking", {
            bookingId: Number(data.bookingId),
          });
        });

        // ─────────────────────────────────────
        // LIVE JOB STATUS
        // ─────────────────────────────────────

        socket.on("job-status-update", (data) => {
          console.log("LIVE JOB STATUS:", data);

          const status =
            data.jobStatus || data.bookingStatus || data.status;

          if (mountedRef.current) {
            setLatestJobStatus({
              bookingId: Number(data.bookingId),
              jobStatus: data.jobStatus,
              bookingStatus: data.bookingStatus || status,
              message: data.message,
            });
          }

          // Update your Zustand job store here if needed.
          if (
            ["completed", "cancelled"].includes(
              String(status).replace(/-/g, "_")
            )
          ) {
            // Clear active job only if your store supports it.
            // setActiveJob(null);
          }
        });

        // Also support the separate user notification event
        socket.on("job-status-updated", (data) => {
          console.log("JOB STATUS NOTIFICATION:", data);
        });

        // ─────────────────────────────────────
        // BOOKING ROOM
        // ─────────────────────────────────────

        socket.on("joined-booking", (data) => {
          console.log("JOINED BOOKING:", data);
        });

        socket.on("join-error", (data) => {
          console.warn("BOOKING JOIN ERROR:", data);
        });

        // ─────────────────────────────────────
        // WORKER LOCATION FEEDBACK
        // ─────────────────────────────────────

        socket.on("worker-location", (data) => {
          console.log("WORKER LOCATION BROADCAST:", data);
        });

        // ─────────────────────────────────────
        // CUSTOMER LOCATION
        // ─────────────────────────────────────

        socket.on("user-location", (data) => {
          console.log("CUSTOMER LOCATION:", data);

          const location = {
            bookingId: Number(data.bookingId),
            latitude: Number(data.latitude),
            longitude: Number(data.longitude),
          };

          if (
            Number.isFinite(location.latitude) &&
            Number.isFinite(location.longitude)
          ) {
            setLastUserLocation(location);
          }
        });

        // ─────────────────────────────────────
        // CHAT
        // ─────────────────────────────────────

        socket.on("chat-message", (message) => {
          console.log("NEW CHAT MESSAGE:", message);

          if (mountedRef.current) {
            setChatMessages((previous) => [
              ...previous,
              message,
            ]);
          }
        });

        socket.on("chat-error", (error) => {
          console.warn("CHAT ERROR:", error.message);
        });

        // ─────────────────────────────────────
        // TRAIN UPDATES
        // ─────────────────────────────────────

        socket.on("train-update", (data) => {
          console.log("TRAIN UPDATE:", data);
        });

        // ─────────────────────────────────────
        // SERVER ERRORS
        // ─────────────────────────────────────

        socket.on("error", (error) => {
          console.warn("SERVER ERROR:", error.message);
        });

      } catch (error) {
        console.warn("SOCKET INITIALIZATION ERROR:", error);
      }
    };

    connectSocket();

    return () => {
      cancelled = true;
      mountedRef.current = false;

      joinedBookingsRef.current.clear();

      socketRef.current?.removeAllListeners();
      socketRef.current?.disconnect();

      socketRef.current = null;

      setIsConnected(false);
    };
  }, [userId, setActiveJob]);

  // ─────────────────────────────────────────────
  // COMMON EMIT
  // ─────────────────────────────────────────────

  const emit = useCallback((event, data) => {
    const socket = socketRef.current;

    if (socket?.connected) {
      socket.emit(event, data);
      return true;
    }

    console.warn("SOCKET NOT CONNECTED. EVENT DROPPED:", event);

    return false;
  }, []);

  // ─────────────────────────────────────────────
  // JOIN BOOKING
  // ─────────────────────────────────────────────

  const joinBookingRoom = useCallback(
    (bookingId) => {
      const id = Number(bookingId);

      if (!Number.isInteger(id) || id <= 0) return false;

      joinedBookingsRef.current.add(id);

      return emit("join-booking", {
        bookingId: id,
      });
    },
    [emit]
  );

  // ─────────────────────────────────────────────
  // LEAVE BOOKING
  // ─────────────────────────────────────────────

  const leaveBookingRoom = useCallback(
    (bookingId) => {
      const id = Number(bookingId);

      joinedBookingsRef.current.delete(id);

      return emit("leave-booking", {
        bookingId: id,
      });
    },
    [emit]
  );

  // ─────────────────────────────────────────────
  // WORKER LIVE LOCATION
  // Matches backend: worker-location-update
  // ─────────────────────────────────────────────

  const updateWorkerLocation = useCallback(
    (
      bookingId,
      latitude,
      longitude,
      { speed, heading } = {}
    ) => {
      return emit("worker-location-update", {
        bookingId: Number(bookingId),
        latitude: Number(latitude),
        longitude: Number(longitude),
        speed,
        heading,
      });
    },
    [emit]
  );

  // ─────────────────────────────────────────────
  // CUSTOMER LOCATION
  // ─────────────────────────────────────────────

  const updateUserLocation = useCallback(
    (bookingId, latitude, longitude) => {
      return emit("update-user-location", {
        bookingId: Number(bookingId),
        latitude: Number(latitude),
        longitude: Number(longitude),
      });
    },
    [emit]
  );

  // ─────────────────────────────────────────────
  // JOB STATUS
  // ─────────────────────────────────────────────

  const updateJobStatus = useCallback(
    (bookingId, status, otp) => {
      return emit("job-status-change", {
        bookingId: Number(bookingId),
        status,
        ...(otp ? { otp } : {}),
      });
    },
    [emit]
  );

  // ─────────────────────────────────────────────
  // CHAT
  // ─────────────────────────────────────────────

  const sendChatMessage = useCallback(
    (bookingId, message) => {
      if (!message?.trim()) return false;

      return emit("chat-message", {
        bookingId: Number(bookingId),
        message: message.trim(),
      });
    },
    [emit]
  );

  // ─────────────────────────────────────────────
  // TRAIN STATUS
  // ─────────────────────────────────────────────

  const updateTrainStatus = useCallback(
    (bookingId, data) => {
      return emit("update-train", {
        bookingId: Number(bookingId),
        ...data,
      });
    },
    [emit]
  );

  // ─────────────────────────────────────────────
  // CLEAR CHAT
  // ─────────────────────────────────────────────

  const clearChatMessages = useCallback(() => {
    setChatMessages([]);
  }, []);

  return {
    socket: socketRef.current,
    isConnected,

    // Booking
    joinBookingRoom,
    leaveBookingRoom,

    // Location
    updateWorkerLocation,
    updateUserLocation,
    lastUserLocation,

    // Job status
    updateJobStatus,
    latestJobStatus,

    // Chat
    sendChatMessage,
    chatMessages,
    clearChatMessages,

    // Other
    updateTrainStatus,
    emit,
  };
};

export default useSocket;
