import {
  getMessaging,
  getToken,
  requestPermission,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';

async function getFcmToken() {
  try {
    const messagingInstance = getMessaging();

    const authStatus = await requestPermission(messagingInstance);

    const enabled =
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL;

    if (!enabled) {
      console.log('❌ Notification permission not granted');
      return null;
    }

    const token = await getToken(messagingInstance);

    console.log('🔥 FCM TOKEN:', token);

    return token;
  } catch (error) {
    console.error('❌ Failed to get FCM token:', error);
    return null;
  }
}

export default getFcmToken;