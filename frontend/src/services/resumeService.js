import api from './api';

export const resumeService = {
  async listResumes() {
    const { data } = await api.get('/resumes');
    return data.resumes;
  },
  async getResume(id) {
    const { data } = await api.get(`/resumes/${id}`);
    return data.resume;
  },
  async createResume(resumeData) {
    const { data } = await api.post('/resumes', resumeData);
    return data.resume;
  },
  async updateResume(id, resumeData) {
    const { data } = await api.put(`/resumes/${id}`, resumeData);
    return data.resume;
  },
  async duplicateResume(id) {
    const { data } = await api.post(`/resumes/${id}/duplicate`);
    return data.resume;
  },
  async deleteResume(id) {
    const { data } = await api.delete(`/resumes/${id}`);
    return data;
  },
};
