const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:4000/api';

function getAccessToken() {
  return localStorage.getItem('accessToken');
}

function setTokens({ accessToken, refreshToken }) {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
}

function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

async function request(path, options = {}) {
  const token = getAccessToken();

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    // Validatsiya xatoliklari massiv bo'lib keladi (express-validator)
    const message =
      data?.error ||
      data?.errors?.[0]?.msg ||
      `So'rov xato bilan tugadi (${res.status})`;
    throw new Error(message);
  }

  return data;
}

/**
 * Bo'sh ('', undefined, null) qiymatlarni query-string'dan chiqarib tashlaydi.
 * MUHIM: backend (express-validator) ba'zi query paramterlarni
 * `optional().isIn([...])` bilan tekshiradi — bo'sh string yuborilsa
 * (masalan filter tanlanmaganda) "maydon mavjud, lekin ro'yxatda yo'q"
 * deb 422 xatolik qaytaradi. Shu sabab bo'sh qiymatlarni umuman
 * yubormaymiz.
 */
function buildQuery(params = {}) {
  const clean = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null
    )
  );
  return new URLSearchParams(clean).toString();
}

export const api = {
  // Auth
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: (refreshToken) =>
    request('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
  me: () => request('/auth/me'),

  // Teachers
  getTeacher: (id) => request(`/teachers/${id}`),

  // Subjects (qidiruv uchun)
  getSubjects: () => request('/subjects'),
  searchSubjects: (query) => request(`/subjects?${buildQuery({ search: query })}`),
  getSubjectTeachers: (subjectId, params = {}) =>
    request(`/subjects/${subjectId}/teachers?${buildQuery(params)}`),

  // Bookings
  createBooking: (payload) =>
    request('/bookings', { method: 'POST', body: JSON.stringify(payload) }),

  // Payments
  initiatePayment: (payload) =>
    request('/payments/initiate', { method: 'POST', body: JSON.stringify(payload) }),

  // Admin
  getAdminStats: () => request('/admin/stats'),
  getPendingTeachers: (params = {}) =>
    request(`/admin/teachers/pending?${buildQuery(params)}`),
  verifyTeacher: (id) => request(`/admin/teachers/${id}/verify`, { method: 'PATCH' }),
  rejectTeacher: (id, reason) =>
    request(`/admin/teachers/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }),
  getUsers: (params = {}) => request(`/admin/users?${buildQuery(params)}`),
  blockUser: (id, reason) =>
    request(`/admin/users/${id}/block`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }),
  unblockUser: (id) => request(`/admin/users/${id}/unblock`, { method: 'PATCH' }),
  getDisputedBookings: (params = {}) =>
    request(`/admin/bookings/disputed?${buildQuery(params)}`),
};

export { getAccessToken, setTokens, clearTokens };

export function formatSom(amount) {
  return new Intl.NumberFormat('uz-UZ').format(amount) + " so'm";
}
