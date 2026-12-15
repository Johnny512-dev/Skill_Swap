import api from './api';

export const bookingService = {
  async createBooking(payload) {
    const { data } = await api.post('/bookings', payload);
    return data;
  },
  async getMyBookings(status) {
    const { data } = await api.get('/bookings/my', {
      params: status && status !== 'All' ? { status } : {}
    });
    return data;
  },
  async getIncomingBookings(status) {
    const { data } = await api.get('/bookings/incoming', {
      params: status && status !== 'All' ? { status } : {}
    });
    return data;
  },
  async acceptBooking(id) {
    const { data } = await api.patch(`/bookings/${id}/accept`);
    return data;
  },
  async rejectBooking(id) {
    const { data } = await api.patch(`/bookings/${id}/reject`);
    return data;
  },
  async cancelBooking(id) {
    const { data } = await api.patch(`/bookings/${id}/cancel`);
    return data;
  },
  async completeBooking(id) {
    const { data } = await api.patch(`/bookings/${id}/complete`);
    return data;
  }
};
