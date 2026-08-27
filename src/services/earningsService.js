import api from './api';

export const earningsService = {
  /**
   * Get earnings summary
   */
  async getSummary() {
    try {
      const response = await api.get('/earnings/summary');
      return response.data.data;
    } catch (error) {
      console.error('Get earnings summary error:', error);
      throw error.response?.data || { error: 'Failed to load earnings' };
    }
  },

  /**
   * Get earnings history
   */
  async getHistory(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.fromDate) queryParams.append('fromDate', params.fromDate);
      if (params.toDate) queryParams.append('toDate', params.toDate);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/earnings/history?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get earnings history error:', error);
      throw error.response?.data || { error: 'Failed to load earnings history' };
    }
  },
};

export default earningsService;