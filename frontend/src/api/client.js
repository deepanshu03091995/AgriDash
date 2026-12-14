import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('agridash_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
      localStorage.removeItem('agridash_token');
      localStorage.removeItem('agridash_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

/** Extracts a human-readable message from an axios error. */
export const errorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (data.details?.length) return `${data.message} (${data.details.map((d) => `${d.field}: ${d.message}`).join('; ')})`;
  return data.message || fallback;
};

export default client;
