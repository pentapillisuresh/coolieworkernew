import api from './api';

export const userService = {
  /**
   * Get user profile
   */
  async getProfile() {
    try {
      const response = await api.get('/users/profile');
      return response.data.data;
    } catch (error) {
      console.error('Get profile error:', error);
      throw error.response?.data || { error: 'Failed to load profile' };
    }
  },

  /**
   * Update profile
   */
  async updateProfile(data) {
    try {
      const response = await api.put('/users/profile', data);
      return response.data.data;
    } catch (error) {
      console.error('Update profile error:', error);
      throw error.response?.data || { error: 'Failed to update profile' };
    }
  },

  /**
   * Change password
   */
  async changePassword(oldPassword, newPassword) {
    try {
      const response = await api.put('/users/change-password', {
        oldPassword,
        newPassword,
      });
      return response.data;
    } catch (error) {
      console.error('Change password error:', error);
      throw error.response?.data || { error: 'Failed to change password' };
    }
  },
};

export default userService;