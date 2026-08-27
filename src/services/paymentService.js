import api from './api';
import { Platform } from 'react-native';

export const paymentService = {
  /**
   * Create Razorpay order
   */
  async createOrder(bookingId) {
    try {
      const response = await api.post(`/payments/booking/${bookingId}/order`);
      return response.data.data;
    } catch (error) {
      console.error('Create order error:', error);
      throw error.response?.data || { error: 'Failed to create payment order' };
    }
  },

  /**
   * Verify payment
   */
  async verifyPayment(bookingId, data) {
    try {
      const response = await api.post(`/payments/booking/${bookingId}/verify`, {
        razorpay_order_id: data.razorpay_order_id,
        razorpay_payment_id: data.razorpay_payment_id,
        razorpay_signature: data.razorpay_signature,
      });
      return response.data.data;
    } catch (error) {
      console.error('Verify payment error:', error);
      throw error.response?.data || { error: 'Payment verification failed' };
    }
  },

  /**
   * Get payment status
   */
  async getPaymentStatus(bookingId) {
    try {
      const response = await api.get(`/payments/booking/${bookingId}/status`);
      return response.data.data;
    } catch (error) {
      console.error('Get payment status error:', error);
      throw error.response?.data || { error: 'Failed to get payment status' };
    }
  },

  /**
   * Get payment history
   */
  async getPaymentHistory(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.status) queryParams.append('status', params.status);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/payments/history?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get payment history error:', error);
      throw error.response?.data || { error: 'Failed to load payment history' };
    }
  },

  /**
   * Get available payment methods
   */
  async getPaymentMethods() {
    try {
      const response = await api.get('/payments/methods');
      return response.data.data;
    } catch (error) {
      console.error('Get payment methods error:', error);
      return [
        { id: 'razorpay', name: 'Razorpay', type: 'gateway' },
        { id: 'upi', name: 'UPI', type: 'gateway' },
        { id: 'cash', name: 'Cash', type: 'offline' },
      ];
    }
  },
};

export default paymentService;