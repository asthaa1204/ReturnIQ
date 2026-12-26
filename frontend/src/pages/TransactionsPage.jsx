import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  ShoppingBag, 
  ShieldAlert, 
  AlertCircle,
  X,
  Eye,
  ArrowRight,
  FileSpreadsheet,
  Layers,
  Sparkles
} from 'lucide-react';
import { getTransactions, explainTransaction, explainPrediction } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import ExplainPredictionModal from '../components/ExplainPredictionModal';

export default function TransactionsPage({ setActivePage, selectedDataset: globalScope, globalSearch: initialSearch }) {
  const [datasetType, setDatasetType] = useState('online_retail');
  const [records, setRecords] = useState([]);
  const [columns, setColumns] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState(initialSearch || '');
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Explanation Modal state
  const [explainModalOpen, setExplainModalOpen] = useState(false);
  const [explanationData, setExplanationData] = useState(null);
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationError, setExplanationError] = useState(null);

  const handleExplainTransaction = async (record) => {
    try {
      setExplainModalOpen(true);
      setExplanationLoading(true);
      setExplanationError(null);
      const txId = record.TransactionID || record.Invoice || record.id;
      let res;
      if (record.TransactionID) {
        res = await explainTransaction(record.TransactionID, 'Random Forest').catch(async () => {
          return await explainPrediction(record, 'Random Forest', txId);
        });
      } else {
        res = await explainPrediction(record, 'Random Forest', txId);
      }
      setExplanationData(res);
    } catch (err) {
      console.error(err);
      setExplanationError('Failed to compute model explanation for this record.');
    } finally {
      setExplanationLoading(false);
    }
  };

  // Sync with global search or dataset scope
  useEffect(() => {
    if (globalScope === 'ieee_fraud' || globalScope === 'online_retail') {
      setDatasetType(globalScope);
      setFilterType('');
      setPage(1);
    }
  }, [globalScope]);

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getTransactions({
        dataset_type: datasetType,
        page,
        page_size: pageSize,
        search: search.trim() || undefined,
        filter_type: filterType || undefined
      });
      setRecords(res.records || []);
      setColumns(res.columns || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch transaction records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [datasetType, page, pageSize, filterType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRecords();
  };

  const handleClearSearch = () => {
    setSearch('');
    setPage(1);
    setTimeout(fetchRecords, 0);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Controls Card */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Dataset Selector Tabs */}
          <div className="inline-flex p-1 bg-white/[0.04] rounded-xl border border-white/[0.08] self-start md:self-auto">
            <button
              onClick={() => { setDatasetType('online_retail'); setFilterType(''); setPage(1); }}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                datasetType === 'online_retail'
                  ? 'bg-blue-600/35 text-cyan-300 border border-blue-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Online Retail II</span>
            </button>
            <button
              onClick={() => { setDatasetType('ieee_fraud'); setFilterType(''); setPage(1); }}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                datasetType === 'ieee_fraud'
                  ? 'bg-blue-600/35 text-cyan-300 border border-blue-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>IEEE-CIS Fraud Detection</span>
            </button>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex items-center space-x-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={datasetType === 'online_retail' ? "Search Invoice, Product, Country..." : "Search Transaction ID, Card, Amount..."}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-white/[0.04] border border-white/[0.08] text-white placeholder-slate-500 focus:bg-white/[0.07] focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500 font-semibold flex items-center space-x-1 mr-1 text-[10px] uppercase tracking-wider">
              <Filter className="w-3 h-3" />
              <span>Filter:</span>
            </span>

            {datasetType === 'online_retail' ? (
              <>
                <button
                  onClick={() => { setFilterType(''); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                    filterType === '' ? 'bg-blue-600/30 border-blue-500/40 text-cyan-300 font-semibold shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-white'
                  }`}
                >
                  All Records
                </button>
                <button
                  onClick={() => { setFilterType('cancellation'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                    filterType === 'cancellation' ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-semibold shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-white'
                  }`}
                >
                  Cancellation Invoices ('C')
                </button>
                <button
                  onClick={() => { setFilterType('negative_qty'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                    filterType === 'negative_qty' ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 font-semibold shadow-[0_0_10px_rgba(244,63,94,0.2)]' : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-white'
                  }`}
                >
                  Negative Qty Events
                </button>
                <button
                  onClick={() => { setFilterType('standard'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                    filterType === 'standard' ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-semibold shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-white'
                  }`}
                >
                  Standard Purchases
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => { setFilterType(''); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                    filterType === '' ? 'bg-blue-600/30 border-blue-500/40 text-cyan-300 font-semibold shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-white'
                  }`}
                >
                  All Records
                </button>
                <button
                  onClick={() => { setFilterType('fraud'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                    filterType === 'fraud' ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 font-semibold shadow-[0_0_10px_rgba(244,63,94,0.2)]' : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-white'
                  }`}
                >
                  Fraudulent (isFraud = 1)
                </button>
                <button
                  onClick={() => { setFilterType('normal'); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                    filterType === 'normal' ? 'bg-blue-600/30 border-blue-500/40 text-cyan-300 font-semibold shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-white'
                  }`}
                >
                  Legitimate (isFraud = 0)
                </button>
              </>
            )}
          </div>

          <div className="flex items-center space-x-3 text-xs text-slate-400">
            <span>Show:</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="border border-white/10 rounded-lg px-2 py-1 text-xs bg-[#0F172A] text-slate-200 focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className="text-slate-400 font-mono">
              {total.toLocaleString()} total entries
            </span>
          </div>
        </div>
      </div>

      {/* Transactions Table Card */}
      <div className="glass-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="py-20">
            <LoadingSpinner message="Fetching filtered transaction records..." />
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-400 text-xs flex items-center justify-center space-x-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            <p className="font-semibold text-slate-200 text-sm">No transaction records match your criteria.</p>
            <p className="text-slate-500">Try resetting filters or checking dataset status in Dataset Management.</p>
            <button
              onClick={() => { setFilterType(''); setSearch(''); setPage(1); }}
              className="mt-2 px-3 py-1.5 bg-blue-600/30 text-cyan-300 border border-blue-500/30 font-semibold rounded-lg text-xs hover:bg-blue-600/40 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-white/[0.03] border-b border-white/[0.07] text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 w-10"></th>
                  {columns.map((col) => (
                    <th key={col} className="py-3 px-4 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                  <th className="py-3 px-4 text-right">Indicator Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] font-mono text-[11px] text-slate-300">
                {records.map((row, idx) => {
                  const isFraud = row.isFraud === 1 || row.isFraud === "1";
                  const isCancellation = row.is_cancellation === true || row.is_cancellation === "True";
                  const isNegativeQty = row.is_negative_qty === true || row.is_negative_qty === "True";

                  return (
                    <tr 
                      key={idx} 
                      onClick={() => setSelectedRecord(row)}
                      className="hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <td className="py-2.5 px-3 text-slate-500 group-hover:text-cyan-400">
                        <Eye className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </td>
                      {columns.map((col) => (
                        <td key={col} className="py-2.5 px-4 whitespace-nowrap max-w-xs truncate">
                          {row[col] !== undefined && row[col] !== null ? String(row[col]) : "—"}
                        </td>
                      ))}
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {datasetType === 'ieee_fraud' ? (
                          isFraud ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                              Fraudulent
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                              Legitimate
                            </span>
                          )
                        ) : (
                          isCancellation ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              'C' Cancellation
                            </span>
                          ) : isNegativeQty ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                              Negative Qty
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              Standard
                            </span>
                          )
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        <div className="p-4 bg-white/[0.02] border-t border-white/[0.07] flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing <span className="font-semibold text-white font-mono">{records.length > 0 ? (page - 1) * pageSize + 1 : 0}</span> to{' '}
            <span className="font-semibold text-white font-mono">{Math.min(page * pageSize, total)}</span> of{' '}
            <span className="font-semibold text-white font-mono">{total.toLocaleString()}</span> entries
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="p-1.5 border border-white/10 rounded-lg hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-mono text-slate-300">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="p-1.5 border border-white/10 rounded-lg hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Record Inspection Slide-Over Drawer */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-end z-50 transition-opacity">
          <div className="w-full max-w-lg bg-[#0B101E]/95 backdrop-blur-2xl border-l border-white/10 h-full shadow-2xl flex flex-col justify-between overflow-hidden">
            {/* Drawer Header */}
            <div className="p-5 border-b border-white/[0.08] flex items-center justify-between bg-white/[0.02]">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-500/10 text-cyan-400 rounded-xl border border-blue-500/30">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Transaction Record Inspector</h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Scope: {datasetType === 'online_retail' ? 'Online Retail II' : 'IEEE-CIS Fraud'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body Key-Value Table */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              <div className="p-3 bg-blue-500/10 border border-blue-500/25 rounded-xl text-xs text-blue-200 flex items-center justify-between">
                <span>Operational Classification:</span>
                <span className="font-bold font-mono text-cyan-300">
                  {selectedRecord.isFraud === 1 ? 'Fraudulent Record' : (
                    selectedRecord.is_cancellation ? 'Cancellation Incurred' : (
                      selectedRecord.is_negative_qty ? 'Negative Adjustment' : 'Standard Legitimate'
                    )
                  )}
                </span>
              </div>

              <div className="border border-white/[0.07] rounded-xl overflow-hidden divide-y divide-white/[0.05] text-xs">
                {Object.entries(selectedRecord).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between p-2.5 hover:bg-white/[0.03]">
                    <span className="font-semibold text-slate-400 font-mono text-[11px]">{key}</span>
                    <span className="font-mono text-white text-[11px] truncate max-w-[240px]">
                      {val !== null && val !== undefined ? String(val) : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-white/[0.08] bg-white/[0.02] flex items-center justify-between">
              {(datasetType === 'ieee_fraud' || selectedRecord.TransactionID || selectedRecord.isFraud !== undefined) ? (
                <button
                  onClick={() => handleExplainTransaction(selectedRecord)}
                  className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-[0_0_12px_rgba(59,130,246,0.3)] flex items-center space-x-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Explain Prediction (SHAP)</span>
                </button>
              ) : <div />}

              <button
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explain Prediction Modal */}
      <ExplainPredictionModal
        isOpen={explainModalOpen}
        onClose={() => setExplainModalOpen(false)}
        explanation={explanationData}
        loading={explanationLoading}
        error={explanationError}
      />
    </div>
  );
}
