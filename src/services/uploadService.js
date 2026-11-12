import api from './api';
import * as FileSystem from 'expo-file-system';

export const uploadService = {
  /**
   * Upload a single file
   */
  async uploadSingle(file, type = 'image') {
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.name || `upload_${Date.now()}.jpg`,
      });

      if (type === 'image') {
        formData.append('type', 'image');
      } else if (type === 'document') {
        formData.append('type', 'document');
      } else if (type === 'video') {
        formData.append('type', 'video');
      }

      const response = await api.post('/upload/single', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data;
    } catch (error) {
      console.error('Upload single error:', error);
      throw error.response?.data || { error: 'Failed to upload file' };
    }
  },

  /**
   * Upload multiple files
   */
  async uploadMultiple(files) {
    try {
      const formData = new FormData();

      files.forEach((file, index) => {
        formData.append('files', {
          uri: file.uri,
          type: file.type || 'image/jpeg',
          name: file.name || `upload_${Date.now()}_${index}.jpg`,
        });
      });

      const response = await api.post('/upload/multiple', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data;
    } catch (error) {
      console.error('Upload multiple error:', error);
      throw error.response?.data || { error: 'Failed to upload files' };
    }
  },

  /**
   * Upload a document (specific endpoint)
   */
  async uploadDocument(documentType, file) {
    try {
      const formData = new FormData();
      formData.append('documentType', documentType);
      formData.append('file', {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.name || `document_${Date.now()}.jpg`,
      });

      const response = await api.post('/documents', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data;
    } catch (error) {
      console.error('Upload document error:', error);
      throw error.response?.data || { error: 'Failed to upload document' };
    }
  },

  /**
   * Upload job photos (before/after)
   */
  async uploadJobPhotos(jobId, files, type = 'before') {
    try {
      const formData = new FormData();

      files.forEach((file, index) => {
        formData.append('photos', {
          uri: file.uri,
          type: file.type || 'image/jpeg',
          name: file.name || `photo_${Date.now()}_${index}.jpg`,
        });
      });

      const response = await api.post(`/jobs/${jobId}/photos?type=${type}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data;
    } catch (error) {
      console.error('Upload job photos error:', error);
      throw error.response?.data || { error: 'Failed to upload photos' };
    }
  },

  /**
   * Delete a file
   */
  async deleteFile(filePath) {
    try {
      const response = await api.delete(`/upload/${encodeURIComponent(filePath)}`);
      return response.data;
    } catch (error) {
      console.error('Delete file error:', error);
      throw error.response?.data || { error: 'Failed to delete file' };
    }
  },


  async getReadSignedUrl(filePath) {
    console.log('filePath::', filePath);
  
    const res = await api.post(`/upload/signed-read?path=${filePath}`, {
    });
    return res.data.data.url;
  }
  };

export default uploadService;