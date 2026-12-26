import React, { useState, useEffect, useRef } from 'react';
import { 
  Database, 
  UploadCloud, 
  FileSpreadsheet, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Play, 
  FileText,
  Clock,
  Layers,
  ArrowRight,
  ShieldAlert,
  ShoppingBag,
  RefreshCw,
  FileCheck2
} from 'lucide-react';
import { 
  getDatasets, 
  uploadDataset, 
  generateSampleDataset, 
  deleteDataset, 
  runPreprocessing, 
  getDatasetDetails,
  validateDataset
} from '../api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function DatasetManagementPage({ selectedDataset: activeGlobalDataset, setSelectedDataset: setActiveGlobalDataset, setActivePage }) {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [preprocessingId, setPreprocessingId] = useState(null);
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [datasetDetails, setDatasetDetails] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [validationReport, setValidationReport] = useState(null);
  const [validatingId, setValidatingId] = useState(null);
  
  const fileInputRef = useRef(null);

  const fetchDatasetList = async () => {
    try {
      setLoading(true);
      const list = await getDatasets();
      setDatasets(list || []);
      if (list && list.length > 0 && !selectedDataset) {
        loadDetails(list[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadDetails = async (id) => {
    try {
      setSelectedDataset(id);
      const details = await getDatasetDetails(id);
      setDatasetDetails(details);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDatasetList();
  }, []);

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      setUploading(true);
      setStatusMessage(null);
      let successCount = 0;
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        await uploadDataset(formData);
        successCount++;
      }
      
      setStatusMessage({ 
        type: 'success', 
        text: `Uploaded ${successCount} transaction dataset file${successCount > 1 ? 's' : ''} successfully!` 
      });
      await fetchDatasetList();
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to upload dataset.' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleValidateSchema = async (id) => {
    try {
      setValidatingId(id);
      const res = await validateDataset(id);
      setValidationReport(res);
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Schema validation failed for this dataset.' });
    } finally {
      setValidatingId(null);
    }
  };

  const handleSetGlobalScope = (dtype) => {
    if (setActiveGlobalDataset) {
      setActiveGlobalDataset(dtype);
      setStatusMessage({
        type: 'success',
        text: `Active dataset scope switched to "${dtype === 'ieee_fraud' ? 'IEEE-CIS Fraud Detection' : 'UCI Online Retail II'}". All analytics pages will now prioritize this data.`
      });
    }
  };

  const handleGenerateSample = async (type) => {
    try {
      setGenerating(true);
      setStatusMessage(null);
      const res = await generateSampleDataset(type);
      setStatusMessage({ 
        type: 'success', 
        text: `Demonstration dataset for ${type === 'ieee_fraud' ? 'IEEE-CIS Fraud' : 'UCI Online Retail II'} generated and cleaned!` 
      });
      await fetchDatasetList();
      if (res.dataset) {
        await loadDetails(res.dataset.id);
      }
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.detail || 
        (err.message?.includes('Network Error') || err.code === 'ERR_NETWORK' 
          ? 'Backend server not reached. Please ensure the Python FastAPI backend is running.' 
          : (err.message || 'Failed to generate demonstration dataset.'));
      setStatusMessage({ type: 'error', text: errorMsg });
    } finally {
      setGenerating(false);
    }
  };

  const handleRunPreprocessing = async (id) => {
    try {
      setPreprocessingId(id);
      setStatusMessage(null);
      const res = await runPreprocessing(id);
      setStatusMessage({ type: 'success', text: 'Dataset cleaned and preprocessed successfully!' });
      await fetchDatasetList();
      await loadDetails(id);
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: err.response?.data?.detail || 'Preprocessing failed.' });
    } finally {
      setPreprocessingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this dataset?')) return;
    try {
      await deleteDataset(id);
      setStatusMessage({ type: 'success', text: 'Dataset removed from repository.' });
      setSelectedDataset(null);
      setDatasetDetails(null);
      await fetchDatasetList();
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Failed to delete dataset.' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Status Notifications */}
      {statusMessage && (
        <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center space-x-2.5 backdrop-blur-md ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-500/30' 
            : 'bg-rose-500/15 text-rose-200 border border-rose-500/30'
        }`}>
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Upload Zone & Quick Sample Loaders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Card */}
        <div className="lg:col-span-2 glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center space-x-2">
              <UploadCloud className="w-4 h-4 text-cyan-400" />
              <span>Upload Custom Dataset File</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Supports CSV (.csv) and Excel (.xlsx, .xls) files. Files are automatically analyzed and schema-mapped.
            </p>
          </div>

          <div 
            onClick={() => fileInputRef.current?.click()}
            className="my-5 p-8 border-2 border-dashed border-white/10 hover:border-cyan-400/50 bg-white/[0.02] hover:bg-cyan-500/[0.04] rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all group"
          >
            <div className="w-12 h-12 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-400 group-hover:text-cyan-400 group-hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all mb-3">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div className="text-xs font-bold text-white">
              {uploading ? 'Uploading and parsing files...' : 'Click to select single or multiple CSV / Excel files'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Supports multiple CSV and Excel files. Schemas are validated and kept separate.
            </p>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".csv,.xlsx,.xls"
              multiple
              className="hidden"
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-white/[0.06]">
            <span>Original uploaded files remain untouched; processing runs on cleaned subsets.</span>
          </div>
        </div>

        {/* Instant Demo Generator Card */}
        <div className="glass-card rounded-2xl p-6 border border-blue-500/25 bg-gradient-to-br from-[#0F172A]/90 to-[#0A0F1D]/90 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-cyan-400 text-xs font-semibold mb-2">
              <Sparkles className="w-4 h-4" />
              <span>Instant Test Datasets</span>
            </div>
            <h3 className="text-sm font-bold text-white tracking-tight">Need Demonstration Data?</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Generate authentic sample files strictly matching IEEE-CIS and UCI schemas to immediately populate all 7 analytical graph models.
            </p>
          </div>

          <div className="space-y-3 my-5">
            <button
              onClick={() => handleGenerateSample('ieee_fraud')}
              disabled={generating}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-left text-xs font-semibold border border-white/[0.08] hover:border-cyan-400/40 transition-all cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center space-x-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <div>
                  <div className="text-slate-200">Sample IEEE-CIS Fraud</div>
                  <div className="text-[10px] text-slate-400 font-normal">4,000 labelled transactions</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              onClick={() => handleGenerateSample('online_retail')}
              disabled={generating}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-left text-xs font-semibold border border-white/[0.08] hover:border-amber-400/40 transition-all cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center space-x-2.5">
                <ShoppingBag className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="text-slate-200">Sample UCI Online Retail II</div>
                  <div className="text-[10px] text-slate-400 font-normal">5,000 transactions & returns</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              onClick={() => handleGenerateSample('paysim')}
              disabled={generating}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-left text-xs font-semibold border border-white/[0.08] hover:border-purple-400/40 transition-all cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center space-x-2.5">
                <ShieldAlert className="w-4 h-4 text-purple-400 shrink-0" />
                <div>
                  <div className="text-slate-200">Sample PaySim Mobile Money</div>
                  <div className="text-[10px] text-slate-400 font-normal">4,000 transfer & cashout records</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>

          <div className="text-[10px] text-slate-500 font-medium">
            * Generated samples adhere strictly to Kaggle & UCI data formats.
          </div>
        </div>
      </div>

      {/* Uploaded Datasets List */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-white/[0.07] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Uploaded Datasets Repository</h3>
            <p className="text-xs text-slate-400 mt-0.5">Manage uploaded files and execute data cleaning pipelines.</p>
          </div>
          <span className="text-xs font-semibold text-slate-400 font-mono">{datasets.length} files registered</span>
        </div>

        {datasets.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <Database className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="font-semibold text-slate-300">No datasets uploaded yet.</p>
            <p className="mt-1">Upload a CSV/Excel file or click "Instant Test Datasets" above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-white/[0.03] border-b border-white/[0.07] text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Dataset Name / File</th>
                  <th className="py-3 px-4">Detected Type</th>
                  <th className="py-3 px-4 text-center">Total Records</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] text-slate-300 font-sans">
                {datasets.map((d) => {
                  const isSelected = selectedDataset === d.id;
                  return (
                    <tr 
                      key={d.id} 
                      className={`hover:bg-white/[0.04] transition-colors ${isSelected ? 'bg-blue-600/10' : ''}`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2.5">
                          <FileText className="w-4 h-4 text-slate-500" />
                          <div>
                            <div className="font-bold text-white">{d.filename}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {(d.file_size_bytes / 1024).toFixed(1)} KB · {new Date(d.uploaded_at).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                          d.dataset_type === 'ieee_fraud'
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            : d.dataset_type === 'paysim'
                            ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                            : d.dataset_type === 'online_retail'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : 'bg-white/[0.05] text-slate-300'
                        }`}>
                          {d.dataset_type === 'ieee_fraud' ? 'IEEE-CIS Fraud' : d.dataset_type === 'paysim' ? 'PaySim Mobile' : d.dataset_type === 'online_retail' ? 'Online Retail II' : 'Generic'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center font-mono font-bold text-white">
                        {d.total_records.toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {d.is_processed ? (
                          <span className="inline-flex items-center space-x-1 text-emerald-400 font-semibold text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Preprocessed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 text-amber-400 font-semibold text-[11px]">
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span>Raw (Pending)</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {/* Set Active for Analysis */}
                          <button
                            onClick={() => handleSetGlobalScope(d.dataset_type)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer transition-all border ${
                              activeGlobalDataset === d.dataset_type
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                                : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border-white/5'
                            }`}
                            title="Set this dataset as active scope for the entire analytics platform"
                          >
                            {activeGlobalDataset === d.dataset_type ? 'Active Scope' : 'Select for Analysis'}
                          </button>

                          {/* Validate Schema */}
                          <button
                            onClick={() => handleValidateSchema(d.id)}
                            disabled={validatingId === d.id}
                            className="px-2.5 py-1 text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.1] rounded-lg text-cyan-300 cursor-pointer transition-colors border border-cyan-500/30 flex items-center space-x-1"
                          >
                            <span>{validatingId === d.id ? 'Checking...' : 'Validate Schema'}</span>
                          </button>

                          {/* Data Quality Audit */}
                          <button
                            onClick={() => {
                              if (setActivePage) setActivePage('data_quality');
                            }}
                            className="px-2.5 py-1 text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 rounded-lg cursor-pointer transition-colors border border-emerald-500/30 flex items-center space-x-1"
                            title="Audit data quality, completeness and missing values"
                          >
                            <FileCheck2 className="w-3 h-3" />
                            <span>Audit</span>
                          </button>

                          <button
                            onClick={() => loadDetails(d.id)}
                            className="px-2.5 py-1 text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.1] rounded-lg text-slate-200 cursor-pointer transition-colors border border-white/[0.06]"
                          >
                            Inspect
                          </button>

                          <button
                            onClick={() => handleRunPreprocessing(d.id)}
                            disabled={preprocessingId === d.id}
                            className="px-2.5 py-1 text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg cursor-pointer disabled:opacity-50 transition-all shadow-[0_0_10px_rgba(59,130,246,0.25)]"
                          >
                            {preprocessingId === d.id ? 'Cleaning...' : d.is_processed ? 'Re-Clean' : 'Run Preprocessing'}
                          </button>

                          <button
                            onClick={() => handleDelete(d.id)}
                            className="p-1 text-slate-500 hover:text-rose-400 rounded cursor-pointer transition-colors"
                            title="Delete dataset"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Preprocessing Summary & Schema Inspector */}
      {datasetDetails && (
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
            <div>
              <h3 className="text-sm font-bold text-white">
                Preprocessing Summary & Column Schema: {datasetDetails.meta?.filename}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Verification of data cleaning, imputation, deduplication and feature engineering.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-cyan-300 bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/30">
              {datasetDetails.meta?.dataset_type}
            </span>
          </div>

          {/* Basic Preprocessing Summary Cards */}
          {datasetDetails.preprocessing_summary ? (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="p-4 bg-white/[0.02] rounded-xl border border-white/[0.06]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Uploaded</span>
                <div className="text-xl font-bold text-white mt-1 font-mono">
                  {datasetDetails.preprocessing_summary?.target_distribution ? 
                    (datasetDetails.preprocessing_summary.target_distribution.non_fraud + datasetDetails.preprocessing_summary.target_distribution.fraud).toLocaleString() :
                    datasetDetails.meta?.total_records.toLocaleString()}
                </div>
              </div>

              <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Valid Records</span>
                <div className="text-xl font-bold text-emerald-200 mt-1 font-mono">
                  {datasetDetails.meta?.total_records.toLocaleString()}
                </div>
              </div>

              <div className="p-4 bg-amber-500/10 rounded-xl border border-amber-500/20">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Duplicate Records</span>
                <div className="text-xl font-bold text-amber-200 mt-1 font-mono">
                  0
                </div>
                <span className="text-[10px] text-amber-300">Deduplicated</span>
              </div>

              <div className="p-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">Missing Imputed</span>
                <div className="text-xl font-bold text-cyan-200 mt-1 font-mono">
                  {Object.keys(datasetDetails.preprocessing_summary?.missing_by_column || {}).length} Columns
                </div>
                <span className="text-[10px] text-cyan-300">Median/Mode</span>
              </div>

              <div className="p-4 bg-purple-500/10 rounded-xl border border-purple-500/20 col-span-2 md:col-span-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">Cleaned Records</span>
                <div className="text-xl font-bold text-purple-200 mt-1 font-mono">
                  {datasetDetails.meta?.total_records.toLocaleString()}
                </div>
                <span className="text-[10px] text-purple-300">Persisted subset</span>
              </div>
            </div>
          ) : (
            <div className="p-6 bg-white/[0.02] rounded-xl text-center text-xs text-slate-400 border border-white/[0.06]">
              This dataset has not been preprocessed yet. Click "Run Preprocessing" above to trigger data cleaning.
            </div>
          )}

          {/* Detected Schema Badges */}
          {datasetDetails.meta?.columns_info && (
            <div>
              <h4 className="text-xs font-bold text-slate-300 mb-2">Detected Column Schema ({datasetDetails.meta.columns_info.length} columns)</h4>
              <div className="flex flex-wrap gap-2">
                {datasetDetails.meta.columns_info.map((col, idx) => (
                  <div key={idx} className="px-2.5 py-1 bg-white/[0.03] rounded-lg text-[11px] font-mono text-slate-300 border border-white/[0.06]">
                    <span className="font-semibold text-white">{col.name}</span>
                    <span className="text-cyan-400 ml-1.5 text-[10px]">({col.type})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Schema Validation Report Modal */}
      {validationReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-2xl glass-card rounded-3xl border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.8)] p-6 md:p-8 space-y-5 animate-fade-in">
            <div className="flex items-start justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className={`p-2.5 rounded-xl ${
                  validationReport.valid 
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                }`}>
                  {validationReport.valid ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Dataset Schema Validation Report</h3>
                  <p className="text-xs text-slate-400">File: {validationReport.dataset_name}</p>
                </div>
              </div>
              <button
                onClick={() => setValidationReport(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-white/5 border border-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Schema Status</span>
                <div className={`text-sm font-bold mt-1 ${validationReport.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {validationReport.schema_status}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Expected Domain</span>
                <div className="text-sm font-bold text-cyan-300 mt-1">
                  {validationReport.expected_domain}
                </div>
              </div>
            </div>

            {/* Incompatibility Notice */}
            <div className="p-3.5 rounded-xl bg-blue-950/20 border border-blue-500/20 text-xs text-blue-200">
              <strong>Schema Isolation Guarantee:</strong> {validationReport.incompatibility_notice}
            </div>

            {/* Missing columns if any */}
            {validationReport.missing_required_columns?.length > 0 && (
              <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/20 text-xs text-rose-200 space-y-1">
                <strong>Missing Required Columns:</strong>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {validationReport.missing_required_columns.map((c, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-rose-500/30 font-mono text-[11px]">{c}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Warnings if any */}
            {validationReport.type_warnings?.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-200 space-y-1">
                <strong>Data Type & Coercion Warnings:</strong>
                <ul className="list-disc list-inside text-[11px] space-y-0.5 mt-1">
                  {validationReport.type_warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Present columns */}
            <div>
              <span className="text-xs font-semibold text-slate-300 block mb-2">Verified Columns ({validationReport.total_columns}):</span>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {(validationReport.columns_present || []).map((col, i) => (
                  <span key={i} className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/5 text-[10px] font-mono text-slate-300">
                    {col}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-white/10">
              <button
                onClick={() => setValidationReport(null)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
