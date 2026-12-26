import React, { useState, useEffect } from 'react';
import { 
  FileCheck2, 
  Database, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  BarChart2, 
  PieChart as PieIcon, 
  Layers, 
  Sparkles, 
  History, 
  RefreshCw, 
  ShieldCheck, 
  Info,
  Clock
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { getDatasets, getDataQualityReport } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';

const DONUT_COLORS = ['#10B981', '#F43F5E', '#F59E0B'];

export default function DataQualityPage({ setActivePage }) {
  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDatasets();
  }, []);

  const fetchDatasets = async () => {
    setLoading(true);
    try {
      const data = await getDatasets();
      setDatasets(data);
      if (data && data.length > 0) {
        setSelectedDatasetId(data[0].id);
        fetchReport(data[0].id);
      }
    } catch (err) {
      console.error('Error fetching datasets:', err);
      setError('Failed to fetch registered datasets.');
    } finally {
      setLoading(false);
    }
  };

  const fetchReport = async (datasetId) => {
    if (!datasetId) return;
    setReportLoading(true);
    setError(null);
    try {
      const data = await getDataQualityReport(datasetId);
      setReport(data);
    } catch (err) {
      console.error('Error fetching data quality report:', err);
      setError(err?.response?.data?.detail || 'Failed to generate data quality audit report.');
    } finally {
      setReportLoading(false);
    }
  };

  const handleSelectDataset = (id) => {
    setSelectedDatasetId(id);
    fetchReport(id);
  };

  // Prepare Missing Values Chart Data
  let missingChartData = [];
  if (Array.isArray(report?.missing_by_column)) {
    missingChartData = report.missing_by_column
      .filter(item => item.missing_count > 0)
      .slice(0, 8)
      .map(item => ({
        column: item.column,
        missing: item.missing_count,
        percentage: item.missing_pct
      }));
  } else if (report?.missing_by_column && typeof report.missing_by_column === 'object') {
    missingChartData = Object.entries(report.missing_by_column)
      .filter(([_, count]) => count > 0)
      .slice(0, 8)
      .map(([col, count]) => ({
        column: col,
        missing: count,
        percentage: report.total_records ? +((count / report.total_records) * 100).toFixed(1) : 0
      }));
  }

  // Prepare Donut Chart Data
  const validRecords = report?.valid_records || 0;
  const invalidRecords = report?.invalid_records || 0;
  const duplicateRecords = report?.duplicate_records ?? report?.duplicates ?? 0;
  const completenessPct = report?.data_completeness_pct ?? report?.completeness_percentage ?? 100;
  const columnTypes = report?.column_types || report?.data_types || {};
  const transformationLog = report?.operations_performed || report?.transformation_log || [];

  const donutData = [
    { name: 'Valid Records', value: validRecords },
    { name: 'Invalid / Incomplete', value: invalidRecords },
    { name: 'Duplicate Records', value: duplicateRecords }
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-card p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-white/[0.08] relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
            <FileCheck2 className="w-4 h-4" />
            <span>Data Health & Governance Audit</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Data Quality Dashboard
          </h2>
          <p className="text-xs md:text-sm text-slate-400 max-w-2xl mt-1">
            Comprehensive schema verification, completeness auditing, null-distribution diagnostics, and end-to-end preprocessing pipeline tracking.
          </p>
        </div>

        {/* Dataset Selector Dropdown */}
        <div className="flex items-center space-x-3">
          <Database className="w-4 h-4 text-cyan-400 shrink-0" />
          <select
            value={selectedDatasetId || ''}
            onChange={(e) => handleSelectDataset(parseInt(e.target.value))}
            className="bg-slate-900 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-white font-semibold focus:outline-none focus:border-cyan-500/50 cursor-pointer shadow-lg"
          >
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.dataset_type}) — {d.record_count?.toLocaleString()} rows
              </option>
            ))}
          </select>
          <button
            onClick={() => fetchReport(selectedDatasetId)}
            className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 border border-white/[0.08] transition-all cursor-pointer"
            title="Refresh Audit Report"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reportLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading || reportLoading ? (
        <LoadingSpinner message="Auditing dataset hygiene, schema integrity, and column distributions..." />
      ) : report ? (
        <>
          {/* Top 4 KPI Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <Database className="w-3.5 h-3.5 text-blue-400" />
                <span>Total Records</span>
              </div>
              <div className="text-lg md:text-xl font-bold text-white mt-1">
                {report.total_records?.toLocaleString() || '0'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Physical dataset rows</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Completeness Rate</span>
              </div>
              <div className="text-lg md:text-xl font-bold text-emerald-400 mt-1">
                {completenessPct !== undefined ? `${completenessPct.toFixed(1)}%` : '—'}
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">Non-missing value density</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>Duplicate Records</span>
              </div>
              <div className="text-lg md:text-xl font-bold text-amber-400 mt-1">
                {duplicateRecords.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Identical multi-column rows</div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-white/[0.08]">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Valid Records</span>
              </div>
              <div className="text-lg md:text-xl font-bold text-cyan-400 mt-1">
                {report.valid_records?.toLocaleString() || '0'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {report.total_records ? `${((report.valid_records / report.total_records) * 100).toFixed(1)}% clean` : '—'}
              </div>
            </div>
          </div>

          {/* Charts Row: Missing Values Distribution & Validity Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Missing Values Chart */}
            <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                    <BarChart2 className="w-4 h-4 text-cyan-400" />
                    <span>Missing Values by Column</span>
                  </h3>
                  <p className="text-xs text-slate-400">Columns with detected null or NaN fields</p>
                </div>
              </div>

              {missingChartData.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={missingChartData}
                      layout="vertical"
                      margin={{ top: 10, right: 30, left: 30, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" />
                      <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                      <YAxis dataKey="column" type="category" stroke="#cbd5e1" fontSize={11} width={85} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                        formatter={(val, name, props) => [
                          `${val.toLocaleString()} missing (${props.payload.percentage}%)`,
                          'Null Count'
                        ]}
                      />
                      <Bar dataKey="missing" fill="#F59E0B" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                  <CheckCircle2 className="w-8 h-8 mb-2 text-emerald-400" />
                  <span className="text-slate-200 font-semibold">Zero Null Values Detected</span>
                  <span className="text-[11px] text-slate-400 mt-1">All examined columns in this dataset have 100% data density.</span>
                </div>
              )}
            </div>

            {/* Validity Donut Chart */}
            <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                    <PieIcon className="w-4 h-4 text-emerald-400" />
                    <span>Record Health & Integrity Breakdown</span>
                  </h3>
                  <p className="text-xs text-slate-400">Ratio of valid, incomplete, and duplicate rows</p>
                </div>
              </div>

              <div className="h-64 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {donutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                      formatter={(val) => [`${val.toLocaleString()} rows`]}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Column Schema Health Table */}
          <div className="glass-card rounded-2xl border border-white/[0.08] overflow-hidden">
            <div className="p-4 md:p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 className="text-sm md:text-base font-bold text-white">Column Schema & Null Diagnostics</h3>
                <p className="text-xs text-slate-400">Inferred data types, non-null counts, and completeness percentages</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-1 rounded bg-white/[0.04] text-slate-300 border border-white/[0.08]">
                {Object.keys(columnTypes).length} Columns
              </span>
            </div>

            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.03] text-slate-400 border-b border-white/[0.08] uppercase text-[10px] tracking-wider sticky top-0 backdrop-blur-md">
                  <tr>
                    <th className="py-2.5 px-4">Column Name</th>
                    <th className="py-2.5 px-4">Inferred Type</th>
                    <th className="py-2.5 px-4 text-right">Non-Null Count</th>
                    <th className="py-2.5 px-4 text-right">Missing Count</th>
                    <th className="py-2.5 px-4 text-right">Completeness</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {Object.entries(columnTypes).map(([col, dtype]) => {
                    let missing = 0;
                    if (Array.isArray(report.missing_by_column)) {
                      const found = report.missing_by_column.find(i => i.column === col);
                      if (found) missing = found.missing_count;
                    } else if (report.missing_by_column) {
                      missing = report.missing_by_column[col] || 0;
                    }
                    const total = report.total_records || 1;
                    const nonNull = total - missing;
                    const pct = ((nonNull / total) * 100).toFixed(1);

                    return (
                      <tr key={col} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-2 px-4 font-mono font-semibold text-white">{col}</td>
                        <td className="py-2 px-4 font-mono text-cyan-400 text-[11px]">{dtype}</td>
                        <td className="py-2 px-4 text-right font-mono text-slate-300">{nonNull.toLocaleString()}</td>
                        <td className="py-2 px-4 text-right font-mono text-amber-400">{missing.toLocaleString()}</td>
                        <td className="py-2 px-4 text-right font-mono text-emerald-400">{pct}%</td>
                        <td className="py-2 px-4 text-center">
                          {missing === 0 ? (
                            <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                              Complete
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-500/10 text-amber-300 border border-amber-500/20">
                              Imputed
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Preprocessing Transformation Audit Trail */}
          <div className="glass-card p-5 rounded-2xl border border-white/[0.08]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm md:text-base font-bold text-white flex items-center space-x-2">
                  <History className="w-4 h-4 text-purple-400" />
                  <span>Preprocessing Transformation Audit Trail</span>
                </h3>
                <p className="text-xs text-slate-400">Verifiable log of automated cleaning and feature engineering operations</p>
              </div>
            </div>

            {transformationLog && transformationLog.length > 0 ? (
              <div className="space-y-2.5">
                {transformationLog.map((step, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05] flex items-start space-x-3">
                    <div className="w-6 h-6 rounded-md bg-purple-500/20 text-purple-300 flex items-center justify-center font-mono text-xs shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      {step}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] text-xs text-slate-400">
                No transformations have been executed on this raw dataset yet. Run the preprocessing pipeline from the Dataset Management module to generate audit logs.
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="glass-card p-12 text-center text-slate-400 rounded-2xl border border-white/[0.08]">
          <Database className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-sm">No dataset selected or no data available to audit.</p>
        </div>
      )}
    </div>
  );
}