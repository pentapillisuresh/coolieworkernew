// src/services/authService.js
import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const authService = {
  /**
   * Register a new user
   */
  async register(data) {
    try {
      const response = await api.post('/auth/register', {
        mobile: data.mobile,
        name: data.name,
        password: data.password,
        role: data.role || 'worker',
      });

      if (response.data.token) {
        await AsyncStorage.setItem('authToken', response.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
        if (response.data.worker) {
          await AsyncStorage.setItem('worker', JSON.stringify(response.data.worker));
        }
      }

      return response.data;
    } catch (error) {
      console.error('Register error:', error);
      const errorData = error.response?.data;
      throw errorData || { error: 'Registration failed' };
    }
  },

  /**
   * Login with mobile and password
   */
  async login(mobile, password) {
    try {
      const response = await api.post('/auth/login', { mobile, password });

      if (response.data.token) {
        await AsyncStorage.setItem('authToken', response.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
        if (response.data.worker) {
          await AsyncStorage.setItem('worker', JSON.stringify(response.data.worker));
        }
      }

      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      const errorData = error.response?.data;
      throw errorData || { error: 'Login failed' };
    }
  },

  /**
   * Send OTP
   */
  async sendOTP(mobile, role = 'worker') {
    try {
      console.log('📤 Sending OTP to:', mobile);
      const response = await api.post('/auth/send-otp', { mobile, role });
      console.log('📥 Send OTP response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Send OTP error:', error);
      const errorData = error.response?.data;
      throw errorData || { error: 'Failed to send OTP' };
    }
  },

  /**
   * Verify OTP - Complete registration
   */
  async verifyOTP(data) {
    try {
      console.log('📤 Verifying OTP:', {
        mobile: data.mobile,
        otp: data.otp,
        name: data.name || 'Worker',
        role: data.role || 'worker',
      });

      const payload = {
        mobile: data.mobile,
        otp: data.otp,
        name: data.name || 'Worker',
        password: data.password || 'temp123',
        role: data.role || 'worker',
        profession: data.profession || 'General',
      };

      const response = await api.post('/auth/verify-otp', payload);
      console.log('📥 Verify OTP response:', response.data);

      if (response.data.token) {
        await AsyncStorage.setItem('authToken', response.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
        if (response.data.worker) {
          await AsyncStorage.setItem('worker', JSON.stringify(response.data.worker));
        }
      }

      return response.data;
    } catch (error) {
      console.error('Verify OTP error:', error);
      const errorData = error.response?.data;
      console.error('Server response:', errorData);
      throw errorData || { error: 'OTP verification failed' };
    }
  },

  /**
   * Resend OTP
   */
  async resendOTP(mobile) {
    try {
      const response = await api.post('/auth/resend-otp', { mobile });
      return response.data;
    } catch (error) {
      console.error('Resend OTP error:', error);
      const errorData = error.response?.data;
      throw errorData || { error: 'Failed to resend OTP' };
    }
  },

  /**
   * Register device token for push notifications
   */
  async registerDeviceToken(deviceToken, deviceType = 'mobile') {
    try {
      const response = await api.post('/auth/device-token', {
        deviceToken,
        deviceType: deviceType || 'mobile',
      });
      return response.data;
    } catch (error) {
      console.error('Register device token error:', error);
      throw error.response?.data || { error: 'Failed to register device' };
    }
  },

  /**
   * Logout
   */
  async logout() {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('worker');
    }
  },

  /**
   * Get current user profile
   */
  async getProfile() {
    try {
      const response = await api.get('/auth/profile');
      return response.data;
    } catch (error) {
      console.error('Get profile error:', error);
      throw error.response?.data || { error: 'Failed to get profile' };
    }
  },

  /**
   * Get stored user from AsyncStorage
   */
  async getStoredUser() {
    try {
      const user = await AsyncStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Get stored user error:', error);
      return null;
    }
  },

  /**
   * Get stored token from AsyncStorage
   */
  async getStoredToken() {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Get stored token error:', error);
      return null;
    }
  },
};

export default authService;