import axios from 'axios';

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  'https://ai-resume-analyzer-3-xudw.onrender.com';

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  signup: async ({ name, email, password }) => {
    const res = await apiClient.post('/api/auth/signup', { name, email, password });
    return res.data;
  },

  login: async ({ email, password }) => {
    const res = await apiClient.post('/api/auth/login', { email, password });
    return res.data;
  },

  getMe: async () => {
    const res = await apiClient.get('/api/auth/me');
    return res.data;
  },

  uploadResume: async (file) => {
    const formData = new FormData();
    formData.append('resume', file);

    const res = await apiClient.post('/api/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return res.data;
  },

  analyzeResume: async (resumeId) => {
    const res = await apiClient.post('/api/analyze', { resumeId });
    return res.data;
  },

  jobMatch: async (resumeId, jobDescription) => {
    const res = await apiClient.post('/api/job-match', { resumeId, jobDescription });
    return { success: true, data: res.data };
  },

  getHistory: async () => {
    const res = await apiClient.get('/api/resumes');
    return res.data;
  },

  getAnalysisByResumeId: async (resumeId) => {
    const res = await apiClient.get(`/api/analysis/${resumeId}`);
    return res.data;
  },
};
