import api from './api';

export const categoryService = {
  /**
   * Get all categories
   */
  async getAllCategories() {
    try {
      const response = await api.get('/categories');
      return response.data.data || [];
    } catch (error) {
      console.error('Get categories error:', error);
      throw error.response?.data || { error: 'Failed to load categories' };
    }
  },

  /**
   * Get category by ID
   */
  async getCategoryById(id) {
    try {
      const response = await api.get(`/categories/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get category error:', error);
      throw error.response?.data || { error: 'Failed to load category' };
    }
  },

  /**
   * Get category by slug with services
   */
  async getCategoryWithServices(slug) {
    try {
      const response = await api.get(`/categories/slug/${slug}`);
      return response.data.data;
    } catch (error) {
      console.error('Get category with services error:', error);
      throw error.response?.data || { error: 'Failed to load category' };
    }
  },

  /**
   * Get categories with service count
   */
  async getCategoriesWithCount() {
    try {
      const response = await api.get('/categories/with-count');
      return response.data.data || [];
    } catch (error) {
      console.error('Get categories with count error:', error);
      throw error.response?.data || { error: 'Failed to load categories' };
    }
  },
};

export default categoryService;