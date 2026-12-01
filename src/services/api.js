import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL =
  // process.env.API_URL || 'http://192.168.0.9:3000/api';
  process.env.API_URL || 'https://api.coolieglobal.com/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('authToken');

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // IMPORTANT:
      // Do not send JSON Content-Type when uploading FormData.
      if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
      } else {
        config.headers['Content-Type'] = 'application/json';
      }
// REQUEST LOGS
console.log('\n========== API REQUEST ==========');
console.log('URL:', `${config.baseURL}${config.url}`);
console.log('Method:', config.method?.toUpperCase());
console.log('Headers:', config.headers);
console.log('Request Params:', config.params);
console.log('Request Body:', config.data);
console.log('=================================\n');


      return config;
    } catch (error) {
      console.error('Request interceptor error:', error);
      return Promise.reject(error);
    }
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // 401 Unauthorized
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('user');

        // Add navigation handling here if needed
      } catch (err) {
        console.error('Error clearing auth:', err);
      }
    }

    // Network error
    if (!error.response) {
      console.error('Network Error:', error.message);

      return Promise.reject(error);
    }

    console.error(
      'API Error:',
      error.response.status,
      error.response.data
    );

    return Promise.reject(error);
  }
);

export default api;
