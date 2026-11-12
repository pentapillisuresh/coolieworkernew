// services/withdrawalService.js
import api from './api';

export default {
  create: async (payload) => {
    const { data } = await api.post('/withdrawals', payload);
    return data.data;
  },
  list: async ({ page = 1, limit = 20 } = {}) => {
    const { data } = await api.get('/withdrawals', { params: { page, limit } });
    return data.data;
  },
};