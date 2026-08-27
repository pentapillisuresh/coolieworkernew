import api from './api';

export const faqService = {
  /**
   * Get FAQs
   */
  async getFAQs(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.category) queryParams.append('category', params.category);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/faq?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get FAQs error:', error);
      throw error.response?.data || { error: 'Failed to load FAQs' };
    }
  },

  /**
   * Get FAQ by ID
   */
  async getFAQById(id) {
    try {
      const response = await api.get(`/faq/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get FAQ error:', error);
      throw error.response?.data || { error: 'Failed to load FAQ' };
    }
  },
};

export default faqService;