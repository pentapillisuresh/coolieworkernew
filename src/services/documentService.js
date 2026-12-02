import api from './api';

export const documentService = {
  /**
   * Upload a document
   */
  async uploadDocument(documentType, file) {
    console.log("file::",file)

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
      return response.data.data;
    } catch (error) {
      console.error('Upload document error:', error);
      throw error.response?.data || { error: 'Failed to upload document' };
    }
  },

  async updateDocument(documentType, file) {
    try {
      console.log("file::",file)
      const formData = new FormData();
      formData.append('documentType', documentType);
      formData.append('file', {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.name || `document_${Date.now()}.jpg`,
      });

      const response = await api.put(`/documents/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data.data;
    } catch (error) {
      console.error('Upload document error:', error);
      throw error.response?.data || { error: 'Failed to upload document' };
    }
  },

  /**
   * Get worker's documents
   */
  async getMyDocuments() {
    try {
      const response = await api.get('/documents/my');
      return response.data.data;
    } catch (error) {
      console.error('Get documents error:', error);
      throw error.response?.data || { error: 'Failed to load documents' };
    }
  },

  /**
   * Delete document
   */
  async deleteDocument(id) {
    try {
      const response = await api.delete(`/documents/${id}`);
      return response.data;
    } catch (error) {
      console.error('Delete document error:', error);
      throw error.response?.data || { error: 'Failed to delete document' };
    }
  },
};

export default documentService;