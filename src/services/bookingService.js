import api from './api';

export const bookingService = {
  /**
   * Create a new booking
   */
  async createBooking(data) {
    try {
      const response = await api.post('/bookings', data);
      return response.data.data;
    } catch (error) {
      console.error('Create booking error:', error);
      throw error.response?.data || { error: 'Failed to create booking' };
    }
  },

  /**
   * Get user's bookings
   */
  async getMyBookings(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.status) queryParams.append('status', params.status);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/bookings/my?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get bookings error:', error);
      throw error.response?.data || { error: 'Failed to load bookings' };
    }
  },

  /**
   * Get booking by ID
   */
  async getBookingById(id) {
    try {
      const response = await api.get(`/bookings/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get booking error:', error);
      throw error.response?.data || { error: 'Failed to load booking' };
    }
  },

  /**
   * Update booking
   */
  async updateBooking(id, data) {
    try {
      const response = await api.put(`/bookings/${id}`, data);
      return response.data.data;
    } catch (error) {
      console.error('Update booking error:', error);
      throw error.response?.data || { error: 'Failed to update booking' };
    }
  },

  /**
   * Cancel booking
   */
  async cancelBooking(id, reason, reasonDetails) {
    try {
      const response = await api.put(`/bookings/${id}/cancel`, {
        reason,
        reasonDetails,
      });
      return response.data;
    } catch (error) {
      console.error('Cancel booking error:', error);
      throw error.response?.data || { error: 'Failed to cancel booking' };
    }
  },

  /**
   * Get booking timeline
   */
  async getBookingTimeline(id) {
    try {
      const response = await api.get(`/bookings/${id}/timeline`);
      return response.data.data;
    } catch (error) {
      console.error('Get timeline error:', error);
      throw error.response?.data || { error: 'Failed to load timeline' };
    }
  },

  /**
   * Update booking group
   */
  async updateGroup(id, groupId) {
    try {
      const response = await api.put(`/bookings/${id}/group`, { groupId });
      return response.data.data;
    } catch (error) {
      console.error('Update group error:', error);
      throw error.response?.data || { error: 'Failed to update group' };
    }
  },
};

export default bookingService;