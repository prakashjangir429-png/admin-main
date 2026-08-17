// services/pageContentService.ts
import api from '../axiosInstance';
export const pageContentService = {
  // CRUD Operations
  create: async (data) => {
    const response = await api.post('/api/page-content', data);
    return response.data;
  },

  getAll: async (params?: {
    search?: string;
    page?: number;
    limit?: number;
    status?: string;
    pageType?: string;
    featured?: boolean;
  }) => {
    const response = await api.get('/api/page-content', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/api/page-content/${id}`);
    return response.data;
  },

  getBySlug: async (slug: string) => {
    const response = await api.get(`/api/page-content/slug/${slug}`);
    return response.data;
  },

  update: async (id: string, data) => {
    const response = await api.put(`/api/page-content/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete(`/api/page-content/${id}`);
    return response.data;
  },

  // Image Upload
  uploadImage: async (file: File, folder: string = 'page-content') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    
    const response = await api.post('/api/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        // You can handle progress here if needed
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / (progressEvent.total || 1)
        );
        console.log(`Upload progress: ${percentCompleted}%`);
      },
    });
    return response.data;
  },

  // Fetch schema definition (you can store this in backend or keep as static)
  getSchema: async () => {
    // Option 1: Fetch from backend endpoint
    // const response = await api.get('/api/page-content/schema');
    // return response.data;
    
    // Option 2: Import static schema (recommended for performance)
    return (await import('./page.json')).default;
  },
};