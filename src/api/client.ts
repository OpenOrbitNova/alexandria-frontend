import axios from 'axios';

const rawApiBase = (
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ||
  '/v1'
).replace(/\/+$/, '');

export const API_BASE_URL = rawApiBase;
export const DASHBOARD_API_BASE_URL = `${rawApiBase}/dashboard`;

export const apiClient = axios.create({
  baseURL: DASHBOARD_API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let currentAccessToken: string | null = localStorage.getItem('alexandria_access_token');

export function setClientToken(token: string | null) {
  currentAccessToken = token;
  if (token) {
    localStorage.setItem('alexandria_access_token', token);
  } else {
    localStorage.removeItem('alexandria_access_token');
  }
}

export function getClientToken(): string | null {
  return currentAccessToken;
}

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

apiClient.interceptors.request.use((config) => {
  if (currentAccessToken) {
    config.headers.Authorization = `Bearer ${currentAccessToken}`;
  }

  // Mandatory system reference & tracing headers
  const referenceCode = generateUUID();
  config.headers['urc'] = referenceCode;
  config.headers['unique-reference-code'] = referenceCode;
  config.headers['clientTimestamp'] = Date.now().toString();

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/login')) {
      originalRequest._retry = true;
      try {
        const res = await axios.post(`${DASHBOARD_API_BASE_URL}/auth/refresh`, {}, { withCredentials: true });
        if (res.data?.data?.accessToken) {
          setClientToken(res.data.data.accessToken);
          originalRequest.headers.Authorization = `Bearer ${res.data.data.accessToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshErr) {
        setClientToken(null);
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

