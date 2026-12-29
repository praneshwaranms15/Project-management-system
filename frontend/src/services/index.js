
import api from './api';

export const employeeService = {
  getAll: (params) => api.get('/employees', { params }),
  getOne: (id) => api.get(`/employees/${id}`),
  update: (id, data) => api.put(`/employees/${id}`, data),
  updateProfile: (data) =>
    api.put('/employees/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/employees/${id}`),
  getPerformance: (id) => api.get(id ? `/employees/${id}/performance` : '/employees/performance/me'),
  getRankings: () => api.get('/employees/rankings'),
  uploadDocument: (data, id) =>
    api.post(id ? `/employees/${id}/documents` : '/employees/documents', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getDocuments: (id) => api.get(id ? `/employees/${id}/documents` : '/employees/documents'),
};

export const attendanceService = {
  checkIn: () => api.post('/attendance/check-in'),
  lunchOut: () => api.post('/attendance/lunch-out'),
  lunchIn: () => api.post('/attendance/lunch-in'),
  checkOut: () => api.post('/attendance/check-out'),
  getToday: () => api.get('/attendance/today'),
  getMy: (params) => api.get('/attendance/my', { params }),
  getAll: (params) => api.get('/attendance', { params }),
  update: (id, data) => api.put(`/attendance/${id}`, data),
  getTodaySummary: () => api.get('/attendance/summary/today'),
};

export const leaveService = {
  apply: (data) => api.post('/leaves', data),
  getMy: (params) => api.get('/leaves/my', { params }),
  getAll: (params) => api.get('/leaves', { params }),
  review: (id, data) => api.put(`/leaves/${id}/review`, data),
  getStats: () => api.get('/leaves/stats'),
};

export const projectService = {
  getAll: (params) => api.get('/projects', { params }),
  getOne: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
};

export const taskService = {
  getAll: (params) => api.get('/tasks', { params }),
  getOne: (id) => api.get(`/tasks/${id}`),
  create: (data) =>
    api.post('/tasks', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) =>
    api.put(`/tasks/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/tasks/${id}`),
  getKanban: (params) => api.get('/tasks/kanban', { params }),
  reorder: (tasks) => api.put('/tasks/reorder', { tasks }),
  addComment: (id, content) => api.post(`/tasks/${id}/comments`, { content }),
  createSubTask: (id, title) => api.post(`/tasks/${id}/subtasks`, { title }),
  updateSubTask: (subtaskId, data) => api.put(`/tasks/subtasks/${subtaskId}`, data),
  deleteSubTask: (subtaskId) => api.delete(`/tasks/subtasks/${subtaskId}`),
};

export const dashboardService = {
  getAdmin: () => api.get('/dashboard/admin'),
  getEmployee: () => api.get('/dashboard/employee'),
};

export const notificationService = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export const reportService = {
  attendance: (params) => api.get('/reports/attendance', { params }),
  performance: (params) => api.get('/reports/performance', { params }),
  tasks: (params) => api.get('/reports/tasks', { params }),
  projects: (params) => api.get('/reports/projects', { params }),
  leaves: (params) => api.get('/reports/leaves', { params }),
  export: (type, format) =>
    api.get(`/reports/export/${type}/${format}`, { responseType: 'blob' }),
};

export const settingsService = {
  get: () => api.get('/settings'),
  update: (data) =>
    api.put('/settings', data, { headers: { 'Content-Type': 'multipart/form-data' } }),

  // Holidays
  getHolidays: (params) => api.get('/settings/holidays', { params }),
  createHoliday: (data) => api.post('/settings/holidays', data),
  deleteHoliday: (id) => api.delete(`/settings/holidays/${id}`),

  // Spark of the Day
  getSparks: () => api.get('/settings/sparks'),
  getTodaySpark: () => api.get('/settings/sparks/today'),
  createSpark: (data) =>
    api.post('/settings/sparks', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateSpark: (id, data) =>
    api.put(`/settings/sparks/${id}`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteSpark: (id) => api.delete(`/settings/sparks/${id}`),
};

export const calendarService = {
  getEvents: (params) => api.get('/calendar', { params }),
};

export const searchService = {
  search: (q) => api.get('/search', { params: { q } }),
};

export const extraService = {
  createWorkLog: (data) => api.post('/work-logs', data),
  getWorkLogs: (params) => api.get('/work-logs', { params }),
  createTimesheet: (data) => api.post('/timesheets', data),
  getTimesheets: (params) => api.get('/timesheets', { params }),
  createDailyTarget: (data) => api.post('/daily-targets', data),
  getDailyTargets: (params) => api.get('/daily-targets', { params }),
  updateDailyTarget: (id, data) => api.put(`/daily-targets/${id}`, data),
  createAnnouncement: (data) => api.post('/announcements', data),
  getAnnouncements: () => api.get('/announcements'),
  getChats: () => api.get('/chats'),
  getOrCreateChat: (participantId) => api.post('/chats', { participantId }),
  sendMessage: (id, content) => api.post(`/chats/${id}/messages`, { content }),
  createNote: (data) => api.post('/notes', data),
  getNotes: (params) => api.get('/notes', { params }),
  updateNote: (id, data) => api.put(`/notes/${id}`, data),
  deleteNote: (id) => api.delete(`/notes/${id}`),
  createMeeting: (data) => api.post('/meetings', data),
  getMeetings: () => api.get('/meetings'),
  updateMeeting: (id, data) => api.put(`/meetings/${id}`, data),
  getActivityLogs: (params) => api.get('/activity-logs', { params }),
  getBirthdays: () => api.get('/birthdays'),
};
