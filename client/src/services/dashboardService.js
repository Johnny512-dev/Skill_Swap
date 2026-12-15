import api from './api';

export const dashboardService = {
  async getPublicOverview() {
    const { data } = await api.get('/dashboard/public');
    return data;
  },
  async getStudentDashboard() {
    const { data } = await api.get('/dashboard/student');
    return data;
  },
  async getNotifications() {
    const { data } = await api.get('/notifications');
    return data;
  },
  async markNotificationRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },
  async markAllNotificationsRead() {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  }
};
