import api from './api';

export const reviewService = {
  async createReview(payload) {
    const { data } = await api.post('/reviews', payload);
    return data;
  },
  async getTutorReviews(tutorId) {
    const { data } = await api.get(`/reviews/tutor/${tutorId}`);
    return data;
  },
  async getMyReviews() {
    const { data } = await api.get('/reviews/my');
    return data;
  }
};
