import axios from 'axios';

const client = axios.create({
  baseURL: '/api-v1',
  timeout: 120000,
});

client.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      console.error(`[AXIOS_AUTH_ERROR] 401 Unauthorized for URL: ${error.config.url}`);
    }
    return Promise.reject(error);
  }
);

export const api = {
  getSamples: () => client.get('/memos-data/samples'),
  ingestFile: (formData: FormData) => client.post('/ingest', formData),
  ingestSample: (modelId: string) => client.post('/ingest/sample', { model_id: modelId }),
  runProfile: (config: any) => client.post('/profile', config),
  runAutotune: () => client.post('/profile/autotune'),
  getAnalysis: () => client.get('/analysis'),
  getHardware: (minRam: number, minFlash: number) => client.get(`/hardware?min_ram=${minRam}&min_flash=${minFlash}`),
  initializeHardware: (boardName: string) => client.post('/hardware/initialize', { board_name: boardName }),
  runSimulation: (config: any) => client.post('/simulate', config),
  getPareto: (size?: number, ram?: number) => client.get('/pareto', { params: { size, ram } }),
  getAnomalyStatus: () => client.get('/anomaly/status'),
  getValidation: (modelId: string) => client.get(`/validation/${modelId}`),
  profileAll: () => client.post('/profile/all'),
  healthCheck: () => client.get('/health'),
  getHardwarePorts: () => client.get('/hardware/ports'),
  connectHardware: (port: string) => client.post('/hardware/connect', { port }),
  validateHardware: (config: any) => client.post('/validate/hardware', config),
  validateSoftware: (config: any) => client.post('/validate', config),
  convertModel: (modelId: string) => client.get(`/convert/${modelId}`),
};
