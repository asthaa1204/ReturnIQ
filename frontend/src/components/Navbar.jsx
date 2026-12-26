import React, { useState } from 'react';
import { 
  Database, 
  RefreshCw, 
  Calendar, 
  ChevronDown, 
  Search,
  Sparkles,
  Layers,
  SlidersHorizontal,
  X
} from 'lucide-react';

export default function Navbar({ 
  activePage, 
  onRefresh, 
  isRefreshing,
  dateRange = 'all',
  setDateRange,
  selectedDataset = 'all',
  setSelectedDataset,
  globalSearch = '',
  setGlobalSearch,
  setActivePage
}) {
  const [showDateDropdown, setShowDateDropdown] = useState(false);
  const [showDatasetDropdown, setShowDatasetDropdown] = useState(false);

  const getPageMeta = (page) => {
    switch (page) {
      case 'overview':
        return { title: 'Executive Overview', breadcrumb: 'Dashboard' };
      case 'transactions':
        return { title: 'Transaction Records', breadcrumb: 'Data Explorer' };
      case 'fraud':
        return { title: 'Fraud Intelligence', breadcrumb: 'ML Classification' };
      case 'returns':
        return { title: 'Return & Cancellation Analysis', breadcrumb: 'Patterns' };
      case 'patterns':
        return { title: 'Pattern Mining & Associations', breadcrumb: 'MLxtend' };
      case 'customers':
        return { title: 'Customer Segmentation', breadcrumb: 'RFM K-Means' };
      case 'model_comparison':
        return { title: 'ML Model Comparison', breadcrumb: 'Benchmarking' };
      case 'heatmap':
        return { title: 'Fraud Pattern Heatmap', breadcrumb: 'Spatio-Temporal' };
      case 'whatif':
        return { title: 'What-If Fraud Simulator', breadcrumb: 'Counterfactual Analysis' };
      case 'data_quality':
        return { title: 'Data Quality & Governance', breadcrumb: 'Data Audit' };
      case 'datasets':
        return { title: 'Dataset Hub & Preprocessing', breadcrumb: 'Pipeline' };
      default:
        return { title: 'Analytics Dashboard', breadcrumb: 'Overview' };
    }
  };

  const { title, breadcrumb } = getPageMeta(activePage);

  const dateRangeLabels = {
    'all': 'All History',
    '30d': 'Past 30 Days',
    '90d': 'Trailing 90D',
    '1y': 'Fiscal Year'
  };

  const datasetLabels = {
    'all': 'All Datasets (Unified)',
    'ieee_fraud': 'IEEE-CIS Fraud',
    'paysim': 'PaySim Mobile Money',
    'online_retail': 'Online Retail II'
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (globalSearch.trim() && setActivePage) {
      setActivePage('transactions');
    }
  };

  return (
    <header className="h-16 bg-[#080C16]/80 backdrop-blur-2xl border-b border-white/[0.07] px-6 lg:px-8 flex items-center justify-between shrink-0 z-20 shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
      {/* Title & Breadcrumb */}
      <div className="flex items-center space-x-4">
        <div>
          <div className="flex items-center space-x-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            <span className="text-slate-400">ReturnIQ</span>
            <span className="text-slate-600">/</span>
            <span className="text-cyan-400">{breadcrumb}</span>
          </div>
          <h1 className="text-base font-bold text-white tracking-tight flex items-center space-x-2">
            <span>{title}</span>
          </h1>
        </div>
      </div>

      {/* Center Search Bar */}
      <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center flex-1 max-w-sm mx-6">
        <div className="relative w-full">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search records, SKU, card, invoice..."
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            className="w-full pl-9 pr-7 py-1.5 text-xs rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-200 placeholder-slate-500 focus:bg-white/[0.07] focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30 transition-all"
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </form>

      {/* Action Controls & Filters */}
      <div className="flex items-center space-x-2.5">
        {/* Dataset Selection Filter Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowDatasetDropdown(!showDatasetDropdown);
              setShowDateDropdown(false);
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-semibold text-slate-300 transition-all cursor-pointer shadow-xs"
            title="Filter active dataset"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span className="max-w-[130px] truncate">{datasetLabels[selectedDataset] || 'Datasets'}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {showDatasetDropdown && (
            <div className="absolute right-0 mt-2 w-56 bg-[#0D1424]/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl p-1.5 z-50">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2.5 py-1">
                Data Scope
              </div>
              {Object.entries(datasetLabels).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    if (setSelectedDataset) setSelectedDataset(key);
                    setShowDatasetDropdown(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                    selectedDataset === key
                      ? 'bg-blue-600/30 text-cyan-300 border border-blue-500/30 font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  {selectedDataset === key && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee]"></span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Date Filter Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowDateDropdown(!showDateDropdown);
              setShowDatasetDropdown(false);
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-semibold text-slate-300 transition-all cursor-pointer shadow-xs"
            title="Filter by time horizon"
          >
            <Calendar className="w-3.5 h-3.5 text-violet-400" />
            <span>{dateRangeLabels[dateRange] || 'Timeframe'}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {showDateDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-[#0D1424]/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl p-1.5 z-50">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2.5 py-1">
                Horizon
              </div>
              {Object.entries(dateRangeLabels).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    if (setDateRange) setDateRange(key);
                    setShowDateDropdown(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                    dateRange === key
                      ? 'bg-blue-600/30 text-cyan-300 border border-blue-500/30 font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span>{label}</span>
                  {dateRange === key && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee]"></span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Data Refresh Control */}
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-xs font-semibold text-slate-200 transition-all cursor-pointer disabled:opacity-50 shadow-xs"
            title="Synchronize and refresh data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-cyan-400' : 'text-slate-400'}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        )}

        {/* Profile Chip */}
        <div className="flex items-center space-x-2 pl-2 border-l border-white/[0.08]">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 text-white flex items-center justify-center text-xs font-bold shadow-[0_0_10px_rgba(59,130,246,0.4)]">
            RQ
          </div>
        </div>
      </div>
    </header>
  );
}
