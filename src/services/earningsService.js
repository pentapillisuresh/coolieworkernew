// services/earningsService.js
import api from './api';

export const earningsService = {
  /**
   * GET /api/earnings/summary
   * Returns:
   *   {
   *     periods: { day, week, month, allTime },
   *     walletBalance, pendingWithdraw, availableBalance,
   *     totalJobs, totalEarned, pendingPayment, completedJobs
   *   }
   */
  async getSummary() {
    try {
      const response = await api.get('/earnings/summary');
      return response.data.data;
    } catch (error) {
      console.error('Get earnings summary error:', error);
      throw {
        error:
          error?.response?.data?.error ||
          error?.data?.error ||
          'Failed to load earnings',
      };
    }
  },

  /**
   * GET /api/earnings/history?fromDate=&toDate=&page=&limit=
   * Returns: { totalItems, items, totalPages, currentPage, itemsPerPage }
   */
  async getHistory({ status, ...params } = {}) {
    const query = { ...params };
    if (status) query.status = status;
    try {
      // Build query params manually (avoids URLSearchParams polyfill issues
      // in older RN builds and skips empty values)
      const query = {};
      if (params.fromDate) query.fromDate = params.fromDate;
      if (params.toDate) query.toDate = params.toDate;
      if (params.page) query.page = params.page;
      if (params.limit) query.limit = params.limit;

      const response = await api.get('/earnings/history', { params: query });
      return response.data.data;
    } catch (error) {
      console.error('Get earnings history error:', error);
      throw {
        error:
          error?.response?.data?.error ||
          error?.data?.error ||
          'Failed to load earnings history',
      };
    }
  },
};

export default earningsService;