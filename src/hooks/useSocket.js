// src/hooks/useSocket.js
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import io from 'socket.io-client';
import 'react-native-url-polyfill/auto';
import useAppStore from '../store/useAppStore';

// const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'ws://192.168.0.9:3000';
const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'ws://api.coolieglobal.com';

export const useSocket = () => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  const userId          = useAppStore((s) => s.user?.id);
  const setActiveJob    = useAppStore((s) => s.setActiveJob);
  const fetchUnreadCount = useAppStore((s) => s.fetchUnreadCount);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const connect = async () => {
      const token = await AsyncStorage.getItem('authToken');
      if (!token || cancelled) return;

      const socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 8000,
        timeout: 20000,
      });

      socketRef.current = socket;

      // ── Connection lifecycle ───────────────────────────────
      socket.on('connect', () => {
        console.log('🔌 socket connected', socket.id);
        setIsConnected(true);
        // Backend already auto-joins user-<id>; no need to emit join-user.
      });

      socket.on('disconnect', (reason) => {
        console.log('🔌 socket disconnected:', reason);
        setIsConnected(false);
      });

      socket.on('connect_error', async (err) => {
        console.warn('Socket connect_error:', err.message);
        setIsConnected(false);
        if (err.message === 'Invalid token' || err.message === 'User not found') {
          // Refresh token, or force logout
          await AsyncStorage.removeItem('authToken');
        }
      });

      // ── Worker: new job assigned ───────────────────────────
      socket.on('new-job-assigned', ({ bookingId, jobData, message }) => {
        console.log('📢 new-job-assigned', bookingId);
        setActiveJob?.({ bookingId, ...jobData });
        // TODO: navigate to job detail / show push banner
      });

      // ── Job status changes ─────────────────────────────────
      socket.on('job-status-update', ({ bookingId, status, message }) => {
        console.log('📢 job-status-update', bookingId, status);
        // TODO: update local job cache; if terminal status, clear active job
      });

      // ── Room join feedback ─────────────────────────────────
      socket.on('joined-booking', ({ bookingId }) => {
        console.log('✅ joined booking room', bookingId);
      });
      socket.on('join-error', ({ bookingId, error }) => {
        console.warn('❌ join-booking failed', bookingId, error);
      });

      // ── Train tracking (worker + customer share this room) ─
      socket.on('train-update', (payload) => {
        console.log('🚆 train-update', payload);
      });

      // ── Chat ───────────────────────────────────────────────
      socket.on('chat-message', (msg) => {
        console.log('💬 chat-message', msg);
        // TODO: append to message store keyed by bookingId
      });

      // ── Customer location (worker navigating to pickup) ────
      socket.on('user-location', ({ bookingId, latitude, longitude }) => {
        // TODO: feed to map
      });

      // ── Server errors ──────────────────────────────────────
      socket.on('error', ({ message }) => console.warn('Server error:', message));
    };

    connect();

    return () => {
      cancelled = true;
      socketRef.current?.removeAllListeners();
      socketRef.current?.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [userId, setActiveJob, fetchUnreadCount]);

  // ── Emit helpers (read live connection state) ────────────
  const emit = useCallback((event, data) => {
    const s = socketRef.current;
    if (s?.connected) {
      s.emit(event, data);
      return true;
    }
    console.warn('Socket not connected, dropped event:', event);
    return false;
  }, []);

  const joinBookingRoom  = useCallback((bookingId) => emit('join-booking', { bookingId }), [emit]);
  const leaveBookingRoom = useCallback((bookingId) => emit('leave-booking', { bookingId }), [emit]);

  /** Worker location — matches backend `update-worker-location`. */
  const updateWorkerLocation = useCallback(
    (bookingId, latitude, longitude, { speed, heading } = {}) =>
      emit('update-worker-location', { bookingId, latitude, longitude, speed, heading }),
    [emit],
  );

  /** Customer-side location (rarely used by worker app, kept for parity). */
  const updateUserLocation = useCallback(
    (bookingId, latitude, longitude) => emit('update-user-location', { bookingId, latitude, longitude }),
    [emit],
  );

  const updateTrainStatus = useCallback(
    (bookingId, data) => emit('update-train', { bookingId, ...data }),
    [emit],
  );

  /** OTP is required by backend for `started` and `completed`. */
  const updateJobStatus = useCallback(
    (bookingId, status, otp) => emit('job-status-change', { bookingId, status, otp }),
    [emit],
  );

  const sendChatMessage = useCallback(
    (bookingId, message) => emit('chat-message', { bookingId, message }),
    [emit],
  );

  return {
    socket: socketRef.current,
    isConnected,
    emit,
    joinBookingRoom,
    leaveBookingRoom,
    updateWorkerLocation,
    updateUserLocation,
    updateTrainStatus,
    updateJobStatus,
    sendChatMessage,
  };
};

export default useSocket;