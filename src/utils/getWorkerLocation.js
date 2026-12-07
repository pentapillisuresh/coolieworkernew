
import * as Location from 'expo-location';

export const getWorkerLocation = async () => {
  try {
    // Request foreground location permission
    const { status } =
      await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      throw new Error('Location permission denied');
    }

    // Get current GPS location
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    const { latitude, longitude } = location.coords;

    return {
      latitude,
      longitude,
    };

  } catch (error) {
    console.error('Get worker location error:', error.message);
    throw error;
  }
};