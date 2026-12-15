import api from './api';

export const availabilityService = {
  async getByTutor(tutorId) {
    const { data } = await api.get(`/availability/${tutorId}`);
    return data;
  },
  async createSlot(payload) {
    const { data } = await api.post('/availability', payload);
    return data;
  },
  async updateSlot(id, payload) {
    const { data } = await api.put(`/availability/${id}`, payload);
    return data;
  },
  async deleteSlot(id) {
    const { data } = await api.delete(`/availability/${id}`);
    return data;
  }
};
