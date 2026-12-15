import api from './api';

export const adminService = {
  async getDashboard() {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },
  async getUsers(params) {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },
  async updateUserStatus(id, accountStatus) {
    const { data } = await api.patch(`/admin/users/${id}/status`, { accountStatus });
    return data;
  },
  async getTutors(params) {
    const { data } = await api.get('/admin/tutors', { params });
    return data;
  },
  async getBookings(params) {
    const { data } = await api.get('/admin/bookings', { params });
    return data;
  },
  async getReviews(params) {
    const { data } = await api.get('/admin/reviews', { params });
    return data;
  },
  async deleteReview(id) {
    const { data } = await api.delete(`/admin/reviews/${id}`);
    return data;
  }
};
