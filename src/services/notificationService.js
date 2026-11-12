import api from './api';

export const notificationService = {
  /**
   * Get user notifications
   */
  async getMyNotifications(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.unreadOnly) queryParams.append('unreadOnly', params.unreadOnly);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/notifications?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get notifications error:', error);
      throw error.response?.data || { error: 'Failed to load notifications' };
    }
  },

  /**
   * Mark notification as read
   */
  async markAsRead(id) {
    console.log("notify ID::",id)
    try {
      const response = await api.put(`/notifications/${id}/read`);
      return response.data.data;
    } catch (error) {
      console.error('Mark as read error:', error);
      throw error.response?.data || { error: 'Failed to mark as read' };
    }
  },

  /**
   * Mark all as read
   */
  async markAllAsRead() {
    try {
      const response = await api.put('/notifications/read-all');
      return response.data;
    } catch (error) {
      console.error('Mark all as read error:', error);
      throw error.response?.data || { error: 'Failed to mark all as read' };
    }
  },

  /**
   * Delete notification
   */
  async deleteNotification(id) {
    try {
      const response = await api.delete(`/notifications/${id}`);
      return response.data;
    } catch (error) {
      console.error('Delete notification error:', error);
      throw error.response?.data || { error: 'Failed to delete notification' };
    }
  },
};

export default notificationService;