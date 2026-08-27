// src/hooks/useSocket.js
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import useAppStore from '../store/useAppStore';

// Import socket.io-client with proper handling
import io from 'socket.io-client';

// Polyfill for URL in React Native
import 'react-native-url-polyfill/auto';

const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://192.168.0.126:3000';

export const useSocket = () => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, setActiveJob, fetchUnreadCount } = useAppStore();

  useEffect(() => {
    const initSocket = async () => {
      try {
        const token = await AsyncStorage.getItem('authToken');
        if (!token || !user) {
          console.log('No token or user, skipping socket connection');
          return;
        }

        // Connection options
        const options = {
          auth: { token },
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 1000,
          timeout: 20000,
          forceNew: true,
        };

        // For React Native, we need to handle the URL properly
        const socketUrl = SOCKET_URL;

        socketRef.current = io(socketUrl, options);

        socketRef.current.on('connect', () => {
          console.log('🔌 Socket connected');
          setIsConnected(true);
          // Join user's room
          if (user?.id) {
            socketRef.current.emit('join-user', { userId: user.id });
          }
        });

        socketRef.current.on('disconnect', () => {
          console.log('🔌 Socket disconnected');
          setIsConnected(false);
        });

        socketRef.current.on('connect_error', (error) => {
          console.error('Socket connection error:', error);
          setIsConnected(false);
        });

        // ─── Socket Events ─────────────────────────────────────────────

        // New job available
        socketRef.current.on('new-job', (data) => {
          console.log('📢 New job available:', data);
          // This will be handled by the jobs screen
        });

        // Job assigned to worker
        socketRef.current.on('job-assigned', (data) => {
          console.log('📢 Job assigned:', data);
          // Navigate to job details or show notification
        });

        // Job status update
        socketRef.current.on('job-status-update', (data) => {
          console.log('📢 Job status update:', data);
          // Refresh job list
        });

        // Booking update
        socketRef.current.on('booking-update', (data) => {
          console.log('📢 Booking update:', data);
        });

        // New notification
        socketRef.current.on('new-notification', () => {
          fetchUnreadCount();
        });

        // Location tracking
        socketRef.current.on('location-update', (data) => {
          console.log('📍 Location update:', data);
        });

        // Payment confirmation
        socketRef.current.on('payment-confirmed', (data) => {
          console.log('💰 Payment confirmed:', data);
        });

        // Training update
        socketRef.current.on('training-update', (data) => {
          console.log('📚 Training update:', data);
        });

      } catch (error) {
        console.error('Socket initialization error:', error);
      }
    };

    if (user?.id) {
      initSocket();
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [user?.id]);

  // ─── Socket Actions ──────────────────────────────────────────────────

  const emit = (event, data) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit(event, data);
    } else {
      console.warn('Socket not connected, cannot emit:', event);
    }
  };

  const joinBookingRoom = (bookingId) => {
    emit('join-booking', { bookingId });
  };

  const leaveBookingRoom = (bookingId) => {
    emit('leave-booking', { bookingId });
  };

  const updateLocation = (bookingId, latitude, longitude) => {
    emit('update-location', { bookingId, latitude, longitude });
  };

  const updateTrainStatus = (bookingId, data) => {
    emit('update-train', { bookingId, ...data });
  };

  const updateJobStatus = (bookingId, status) => {
    emit('job-status-change', { bookingId, status });
  };

  return {
    socket: socketRef.current,
    isConnected,
    emit,
    joinBookingRoom,
    leaveBookingRoom,
    updateLocation,
    updateTrainStatus,
    updateJobStatus,
  };
};

export default useSocket;