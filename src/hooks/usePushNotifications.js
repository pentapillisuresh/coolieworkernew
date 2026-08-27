import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import authService from '../services/authService';
import useAppStore from '../store/useAppStore';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const usePushNotifications = () => {
  const { user, isAuthenticated, fetchUnreadCount } = useAppStore();
  const notificationListener = useRef();
  const responseListener = useRef();

  // Register for push notifications
  const registerForPushNotifications = async () => {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Push notification permission denied');
        return;
      }

      // Get the token
      const token = await Notifications.getDevicePushTokenAsync();
      
      // Register token with backend
      if (token && isAuthenticated && user) {
        await authService.registerDeviceToken(
          token.data,
          Platform.OS === 'ios' ? 'ios' : 'android'
        );
        console.log('📱 Push token registered:', token.data);
      }

      // Android-specific channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF6B35',
          sound: 'default',
          bypassDnd: true,
          enableVibrate: true,
        });
      }
    } catch (error) {
      console.error('Push notification registration error:', error);
    }
  };

  useEffect(() => {
    // Register when user is authenticated
    if (isAuthenticated && user) {
      registerForPushNotifications();
    }

    // Listen for incoming notifications
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('📨 Notification received:', notification);
        // Update badge count
        fetchUnreadCount();
      }
    );

    // Listen for notification tap
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        console.log('📨 Notification tapped:', data);
        
        // Navigate based on notification data
        if (data.type === 'job' && data.bookingId) {
          router.push(`/job/${data.bookingId}`);
        } else if (data.type === 'payment') {
          router.push('/(tabs)/earnings');
        } else if (data.type === 'training') {
          router.push('/training');
        } else if (data.type === 'ticket') {
          router.push('/support');
        } else {
          router.push('/(tabs)/notifications');
        }
      }
    );

    // Cleanup
    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [isAuthenticated, user]);

  // Send local notification (for demo/testing)
  const sendLocalNotification = async (title, body, data = {}) => {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Send immediately
      });
    } catch (error) {
      console.error('Send local notification error:', error);
    }
  };

  return {
    registerForPushNotifications,
    sendLocalNotification,
  };
};

export default usePushNotifications;