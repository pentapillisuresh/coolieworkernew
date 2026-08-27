import api from './api';

export const promotionService = {
  /**
   * Get active promotions
   */
  async getActivePromotions(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/promotions?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get promotions error:', error);
      throw error.response?.data || { error: 'Failed to load promotions' };
    }
  },

  /**
   * Get promotion by ID
   */
  async getPromotionById(id) {
    try {
      const response = await api.get(`/promotions/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get promotion error:', error);
      throw error.response?.data || { error: 'Failed to load promotion' };
    }
  },
};

export default promotionService;