import api from './api';

export const aiService = {
  async getStatus() {
    const { data } = await api.get('/ai/status');
    return data;
  },
  async generateSummary(resume) {
    const { data } = await api.post('/ai/summary', { resume });
    return data;
  },
  async improveProject(project, targetRole = '') {
    const { data } = await api.post('/ai/improve-project', { project, targetRole });
    return data;
  },
  async fixGrammar(text) {
    const { data } = await api.post('/ai/grammar', { text });
    return data;
  },
  async rewriteProfessional(text, context = 'experience') {
    const { data } = await api.post('/ai/rewrite-professional', { text, context });
    return data;
  },
  async analyzeAts(resume, targetRole = '', jobDescription = '') {
    const { data } = await api.post('/ai/ats-analysis', {
      resume,
      targetRole,
      jobDescription,
    });
    return data;
  },
};
