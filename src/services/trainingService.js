import api from './api';

export const trainingService = {
  /**
   * Get trainings
   */
  async getTrainings(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.isActive !== undefined) queryParams.append('isActive', params.isActive);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/training?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get trainings error:', error);
      throw error.response?.data || { error: 'Failed to load trainings' };
    }
  },

  /**
   * Get training by ID
   */
  async getTrainingById(id) {
    try {
      const response = await api.get(`/training/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get training error:', error);
      throw error.response?.data || { error: 'Failed to load training' };
    }
  },

  /**
   * Submit quiz
   */
  async submitQuiz(quizId, answers) {
    try {
      const response = await api.post(`/training/quiz/${quizId}/submit`, {
        answers,
      });
      return response.data.data;
    } catch (error) {
      console.error('Submit quiz error:', error);
      throw error.response?.data || { error: 'Failed to submit quiz' };
    }
  },

  /**
   * Get worker progress
   */
  async getMyProgress() {
    try {
      const response = await api.get('/training/my/progress');
      return response.data.data;
    } catch (error) {
      console.error('Get progress error:', error);
      throw error.response?.data || { error: 'Failed to load progress' };
    }
  },

  /**
   * Get certificate
   */
  async getCertificate(id) {
    try {
      const response = await api.get(`/training/certificate/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get certificate error:', error);
      throw error.response?.data || { error: 'Failed to load certificate' };
    }
  },
};

export default trainingService;