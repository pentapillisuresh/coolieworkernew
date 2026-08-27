import api from './api';

export const serviceService = {
  /**
   * Get all services with filters
   */
  async getAllServices(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.categoryId) queryParams.append('categoryId', params.categoryId);
      if (params.isActive !== undefined) queryParams.append('isActive', params.isActive);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/services?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get services error:', error);
      throw error.response?.data || { error: 'Failed to load services' };
    }
  },

  /**
   * Get service by ID
   */
  async getServiceById(id) {
    try {
      const response = await api.get(`/services/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get service error:', error);
      throw error.response?.data || { error: 'Failed to load service' };
    }
  },

  /**
   * Get services by category slug
   */
  async getServicesByCategorySlug(slug) {
    try {
      const response = await api.get(`/services/category/${slug}`);
      return response.data.data || [];
    } catch (error) {
      console.error('Get services by category error:', error);
      throw error.response?.data || { error: 'Failed to load services' };
    }
  },

  /**
   * Get top services
   */
  async getTopServices(limit = 10) {
    try {
      const response = await api.get(`/services/top?limit=${limit}`);
      return response.data.data || [];
    } catch (error) {
      console.error('Get top services error:', error);
      return [];
    }
  },

  /**
   * Check service availability
   */
  async checkAvailability(id, date, time, workers = false) {
    try {
      const response = await api.get(`/services/${id}/availability`, {
        params: { date, time, workers: workers ? 'true' : 'false' },
      });
      return response.data.data;
    } catch (error) {
      console.error('Check availability error:', error);
      throw error.response?.data || { error: 'Failed to check availability' };
    }
  },
};

export default serviceService;