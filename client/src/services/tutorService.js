import api from './api';

export const tutorService = {
  async searchTutors(params) {
    const { data } = await api.get('/tutors', { params });
    return data;
  },
  async getTutorById(id) {
    const { data } = await api.get(`/tutors/${id}`);
    return data;
  },
  async getMyOfferings() {
    const { data } = await api.get('/tutors/my/offerings');
    return data;
  },
  async createOffering(payload) {
    const { data } = await api.post('/tutors/offerings', payload);
    return data;
  },
  async updateOffering(id, payload) {
    const { data } = await api.put(`/tutors/offerings/${id}`, payload);
    return data;
  },
  async deleteOffering(id) {
    const { data } = await api.delete(`/tutors/offerings/${id}`);
    return data;
  }
};
