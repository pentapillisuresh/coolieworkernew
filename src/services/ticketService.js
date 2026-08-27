import api from './api';

export const ticketService = {
  /**
   * Create ticket
   */
  async createTicket(data) {
    try {
      const response = await api.post('/tickets', {
        subject: data.subject,
        message: data.message,
        category: data.category,
        priority: data.priority,
      });
      return response.data.data;
    } catch (error) {
      console.error('Create ticket error:', error);
      throw error.response?.data || { error: 'Failed to create ticket' };
    }
  },

  /**
   * Get user's tickets
   */
  async getMyTickets(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.status) queryParams.append('status', params.status);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/tickets/my?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get tickets error:', error);
      throw error.response?.data || { error: 'Failed to load tickets' };
    }
  },

  /**
   * Get ticket by ID
   */
  async getTicketById(id) {
    try {
      const response = await api.get(`/tickets/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Get ticket error:', error);
      throw error.response?.data || { error: 'Failed to load ticket' };
    }
  },

  /**
   * Reply to ticket
   */
  async replyToTicket(id, message) {
    try {
      const response = await api.post(`/tickets/${id}/reply`, { message });
      return response.data.data;
    } catch (error) {
      console.error('Reply to ticket error:', error);
      throw error.response?.data || { error: 'Failed to reply' };
    }
  },
};

export default ticketService;