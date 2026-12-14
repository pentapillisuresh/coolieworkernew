import { getWorkerLocation } from '../utils/getWorkerLocation';
import api from './api';

export const workerService = {
  /**
   * Register as a worker
   */
  async registerWorker(data) {
    try {
      const response = await api.post('/workers/register', {
        profession: data.profession,
        experience: data.experience,
        description: data.description,
        latitude: data.latitude,
        longitude: data.longitude,
      });
      return response.data.data;
    } catch (error) {
      console.error('Register worker error:', error);
      throw error.response?.data || { error: 'Failed to register worker' };
    }
  },

  /**
   * Get worker profile
   */
  async getMyProfile() {
    try {
      const response = await api.get('/workers/profile/me');
      return response.data.data;
    } catch (error) {
      console.error('Get worker profile error:', error);
      throw error.response?.data || { error: 'Failed to load profile' };
    }
  },

  /**
   * Update worker profile
   */
  async updateProfile(data) {
    try {
      const response = await api.put('/workers/profile', data);
      return response.data.data;
    } catch (error) {
      console.error('Update profile error:', error);
      throw error.response?.data || { error: 'Failed to update profile' };
    }
  },

  /**
   * Update location
   */
  async updateLocation(latitude, longitude) {
    try {
      const response = await api.put('/workers/location', { latitude, longitude });
      return response.data.data;
    } catch (error) {
      console.error('Update location error:', error);
      throw error.response?.data || { error: 'Failed to update location' };
    }
  },

  /**
   * Toggle availability
   */
  async toggleAvailability() {
    
    try {
      const { latitude, longitude } = await getWorkerLocation();
      console.log("location::",latitude,",", longitude)
      const response = await api.patch('/workers/availability',{
        latitude,
        longitude,
      });
      return response.data.data;
    } catch (error) {
      console.error('Toggle availability error:', error);
      throw error.response?.data || { error: 'Failed to toggle availability' };
    }
  },

  /**
   * Get worker stats
   */
  async getStats() {
    try {
      const response = await api.get('/workers/user/stats');
      return response.data.data;
    } catch (error) {
      console.error('Get stats error:', error);
      throw error.response?.data || { error: 'Failed to load stats' };
    }
  },

  /**
   * Get bank details
   */
  async getBankDetails() {
    try {
      const response = await api.get('/workers/bank');
      return response.data.data;
    } catch (error) {
      console.error('Get bank details error:', error);
      throw error.response?.data || { error: 'Failed to load bank details' };
    }
  },

  /**
   * Add/Update bank details
   */
  async saveBankDetails(data) {
    try {
      const response = await api.post('/workers/bank', data);
      return response.data.data;
    } catch (error) {
      console.error('Save bank details error:', error);
      throw error.response?.data || { error: 'Failed to save bank details' };
    }
  },

  /**
   * Get worker by ID (public)
   */
  async getWorkerById(id) {
    try {
      const response = await api.get(`/workers/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get worker error:', error);
      throw error.response?.data || { error: 'Failed to load worker' };
    }
  },
};

export default workerService;