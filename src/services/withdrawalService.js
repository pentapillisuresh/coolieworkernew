// services/withdrawalService.js
import api from './api';

export default {
  /**
   * POST /api/withdrawals
   * Body: { amount, upiId, notes? }
   * Returns: { request, balance }
   */
  create: async (payload) => {
    try {
      const { data } = await api.post('/withdrawals', payload);
      if (data?.success === false) {
        throw { error: data.error || 'Failed to submit withdrawal' };
      }
      return data.data;
    } catch (error) {
      // Normalize error shape so the screen can read `err.error` consistently
      const msg =
        error?.response?.data?.error ||
        error?.data?.error ||
        error?.error ||
        'Failed to submit withdrawal';
      throw { error: msg };
    }
  },

  /**
   * GET /api/withdrawals?page=&limit=
   * Returns: { totalItems, items, totalPages, currentPage, itemsPerPage }
   */
  list: async ({ page = 1, limit = 20 } = {}) => {
    try {
      const { data } = await api.get('/withdrawals', {
        params: { page, limit },
      });
      return data.data;
    } catch (error) {
      const msg =
        error?.response?.data?.error ||
        error?.data?.error ||
        error?.error ||
        'Failed to load withdrawal history';
      throw { error: msg };
    }
  },

  /**
   * GET /api/withdrawals/balance
   * Returns: { walletBalance, pendingWithdraw, availableBalance, currency }
   */
  getBalance: async () => {
    try {
      const { data } = await api.get('/withdrawals/balance');
      return data.data;
    } catch (error) {
      const msg =
        error?.response?.data?.error ||
        error?.data?.error ||
        error?.error ||
        'Failed to load balance';
      throw { error: msg };
    }
  },

  /**
   * GET /api/withdrawals/:id
   */
  getById: async (id) => {
    try {
      const { data } = await api.get(`/withdrawals/${id}`);
      return data.data;
    } catch (error) {
      const msg =
        error?.response?.data?.error ||
        error?.data?.error ||
        error?.error ||
        'Failed to load withdrawal';
      throw { error: msg };
    }
  },

  /**
   * DELETE /api/withdrawals/:id  — worker cancels their pending request
   */
  cancel: async (id) => {
    try {
      const { data } = await api.delete(`/withdrawals/${id}`);
      return data;
    } catch (error) {
      const msg =
        error?.response?.data?.error ||
        error?.data?.error ||
        error?.error ||
        'Failed to cancel withdrawal';
      throw { error: msg };
    }
  },
};