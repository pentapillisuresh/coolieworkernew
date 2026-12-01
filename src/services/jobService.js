import api from './api';

export const jobService = {
  /**
   * Get worker's jobs
   */
  async getMyJobs(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.status) queryParams.append('status', params.status);
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      const response = await api.get(`/jobs/my?${queryParams.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get jobs error:', error);
      throw error.response?.data || { error: 'Failed to load jobs' };
    }
  },

  /**
   * Get job by ID
   */
  async getJobById(id) {
    console.log("jobID::",id)
    try {
      const response = await api.get(`/jobs/${id}/byworker`);
      return response.data.data;
    } catch (error) {
      console.error('Get job error:', error);
      throw error.response?.data || { error: 'Failed to load job' };
    }
  },

  /**
   * Accept a job
   */
  async acceptJob(id) {
    try {
      const response = await api.put(`/jobs/${id}/accept`);
      return response.data.data;
    } catch (error) {
      console.error('Accept job error:', error);
      throw error.response?.data || { error: 'Failed to accept job' };
    }
  },

  async onTheWay(id) {
    try {
      const response = await api.put(`/jobs/${id}/on-the-way`);
      return response.data.data;
    } catch (error) {
      console.error('Accept job error:', error);
      throw error.response?.data || { error: 'Failed to accept job' };
    }
  },

  /**
   * Arrive at location
   */
  async arriveAtLocation(id) {
    try {
      const response = await api.put(`/jobs/${id}/arrive`);
      return response.data.data;
    } catch (error) {
      console.error('Arrive at location error:', error);
      throw error.response?.data || { error: 'Failed to update arrival' };
    }
  },

  /**
   * Confirm OTP
   */
  async confirmOTP(id, otp) {
    try {
      const response = await api.post(`/jobs/${id}/confirm-otp`, { otp });
      return response.data;
    } catch (error) {
      console.error('Confirm OTP error:', error);
      throw error.response?.data || { error: 'Failed to verify OTP' };
    }
  },

  /**
   * Complete job
   */
  async completeJob(id, data = {}) {
    try {
      const response = await api.put(`/jobs/${id}/complete`, {
        afterPhotos: data.afterPhotos,
        notes: data.notes,
      });
      return response.data.data;
    } catch (error) {
      console.error('Complete job error:', error);
      throw error.response?.data || { error: 'Failed to complete job' };
    }
  },

  /**
   * Cancel job
   */
  async cancelJob(id, reason) {
    try {
      const response = await api.put(`/jobs/${id}/cancel`, { reason });
      return response.data;
    } catch (error) {
      console.error('Cancel job error:', error);
      throw error.response?.data || { error: 'Failed to cancel job' };
    }
  },

  /**
   * Upload job photos
   */
  async uploadJobPhotos(jobId, photos, type = 'before') {
    try {
      const formData = new FormData();

      photos.forEach((photo, i) => {
        formData.append('photos', {
          uri: photo.uri,
          type: photo.type || 'image/jpeg',
          name: photo.name || `photo_${type}_${Date.now()}_${i}.jpg`,
        });
      });

      const response = await api.post(
        `/jobs/${jobId}/photos?type=${type}`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000, // 60s for slow connections
        }
      );

      // Backend returns { success, data: { photos: string[], type } }
      return response.data.data;
    } catch (error) {
      console.error('Upload photos error:', error?.response?.data || error);
      throw error.response?.data || { error: 'Failed to upload photos' };
    }
  },

  /**
   * Update worker location
   */
  async updateLocation(id, latitude, longitude) {
    try {
      const response = await api.put(`/jobs/${id}/location`, {
        latitude,
        longitude,
      });
      return response.data.data;
    } catch (error) {
      console.error('Update location error:', error);
      throw error.response?.data || { error: 'Failed to update location' };
    }
  },

  /**
   * Rate job
   */
  async rateJob(id, rating, feedback) {
    try {
      const response = await api.put(`/jobs/${id}/rating`, { rating, feedback });
      return response.data.data;
    } catch (error) {
      console.error('Rate job error:', error);
      throw error.response?.data || { error: 'Failed to submit rating' };
    }
  },

  /**
   * Get job history
   */
  async getJobHistory(id) {
    try {
      const response = await api.get(`/jobs/${id}/history`);
      return response.data.data;
    } catch (error) {
      console.error('Get job history error:', error);
      throw error.response?.data || { error: 'Failed to load history' };
    }
  },
};

export default jobService;