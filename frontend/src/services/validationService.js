import api from './api';

export const validationService = {
  async validateResume(resume, domAudit = null, jobDescription = '', targetRole = '') {
    const { data } = await api.post('/validation/resume', {
      resume,
      domAudit,
      jobDescription,
      targetRole,
    });
    return data;
  },

  async verifyLocation(location) {
    const { data } = await api.post('/validation/location', { location });
    return data;
  },
};
