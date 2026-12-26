import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

export const getOverviewDashboard = () => api.get('/overview/dashboard').then(res => res.data);
export const getTransactions = (params) => api.get('/overview/transactions', { params }).then(res => res.data);

export const getDatasets = () => api.get('/datasets/').then(res => res.data);
export const getDatasetDetails = (id) => api.get(`/datasets/${id}`).then(res => res.data);
export const uploadDataset = (formData) => api.post('/datasets/upload', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
}).then(res => res.data);
export const generateSampleDataset = (datasetType) => {
  return api.post('/datasets/generate-sample', null, {
    params: { dataset_type: datasetType }
  }).then(res => res.data);
};
export const deleteDataset = (id) => api.delete(`/datasets/${id}`).then(res => res.data);
export const validateDataset = (id) => api.get(`/datasets/${id}/validate`).then(res => res.data);

export const runPreprocessing = (datasetId) => api.post(`/preprocessing/${datasetId}/run`).then(res => res.data);
export const getPreprocessingSummaries = () => api.get('/preprocessing/all').then(res => res.data);

export const trainFraudModel = (payload) => api.post('/fraud/train', payload).then(res => res.data);
export const getFraudModels = () => api.get('/fraud/models').then(res => res.data);
export const predictFraud = (features, algorithm = 'Random Forest') => 
  api.post('/fraud/predict', { features }, { params: { algorithm } }).then(res => res.data);
export const explainPrediction = (features, algorithm = 'Random Forest', transactionId = null) => 
  api.post('/fraud/explain', { features }, { params: { algorithm, transaction_id: transactionId } }).then(res => res.data);
export const explainTransaction = (transactionId, algorithm = 'Random Forest') => 
  api.get(`/fraud/explain-transaction/${transactionId}`, { params: { algorithm } }).then(res => res.data);
export const getFlaggedTransactions = (algorithm = 'Random Forest', limit = 15) => 
  api.get('/fraud/flagged-transactions', { params: { algorithm, limit } }).then(res => res.data);
export const getSampleFeatures = () => api.get('/fraud/sample-features').then(res => res.data);

export const getReturnAnalysis = () => api.get('/returns/analysis').then(res => res.data);

export const getCustomerSegmentation = (nClusters = 4) => 
  api.get('/customers/segmentation', { params: { n_clusters: nClusters } }).then(res => res.data);

export const getAssociationRules = (params) => 
  api.get('/patterns/rules', { params }).then(res => res.data);

export const askQuestion = (query, context = null) => 
  api.post('/qa/ask', { query, context }).then(res => res.data);
export const getSuggestedQuestions = () => api.get('/qa/suggested').then(res => res.data);

export const getModelComparison = (datasetType = 'ieee_fraud') =>
  api.get('/fraud/comparison', { params: { dataset_type: datasetType } }).then(res => res.data);
export const runModelComparison = (datasetType = 'ieee_fraud', testSize = 0.2) =>
  api.post('/fraud/compare-train', null, { params: { dataset_type: datasetType, test_size: testSize } }).then(res => res.data);
export const simulateWhatIf = (baselineFeatures, modifiedFeatures, algorithm = 'Random Forest') =>
  api.post('/fraud/what-if', { baseline_features: baselineFeatures, modified_features: modifiedFeatures }, { params: { algorithm } }).then(res => res.data);

export const getFraudHeatmapPatterns = (datasetId = null, datasetType = null) =>
  api.get('/heatmap/patterns', { params: { dataset_id: datasetId, dataset_type: datasetType } }).then(res => res.data);

export const getDataQualityReport = (datasetId) =>
  api.get(`/datasets/${datasetId}/data-quality`).then(res => res.data);
export const updateColumnMapping = (datasetId, columnMapping) =>
  api.post(`/datasets/${datasetId}/column-mapping`, { column_mapping: columnMapping }).then(res => res.data);

export default api;
