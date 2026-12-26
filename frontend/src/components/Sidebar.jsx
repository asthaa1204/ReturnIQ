import React from 'react';
import { 
  LayoutDashboard, 
  ReceiptText, 
  ShieldAlert, 
  RotateCcw, 
  GitFork, 
  Users, 
  Database,
  Layers,
  ChevronRight,
  TrendingUp,
  Activity,
  Zap,
  GitCompare,
  Compass,
  Sliders,
  FileCheck2
} from 'lucide-react';

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, desc: 'Executive Analytics & 7 Graphs' },
  { id: 'transactions', label: 'Transactions', icon: ReceiptText, desc: 'Dataset Record Explorer' },
  { id: 'fraud', label: 'Fraud Detection', icon: ShieldAlert, desc: 'Classification & ML Anomaly Models' },
  { id: 'returns', label: 'Return Analysis', icon: RotateCcw, desc: 'Negative Qty & Cancellations' },
  { id: 'patterns', label: 'Pattern Mining', icon: GitFork, desc: 'Apriori & FP-Growth Rules' },
  { id: 'customers', label: 'Customer Analysis', icon: Users, desc: 'RFM & K-Means Clusters' },
  { id: 'model_comparison', label: 'Model Comparison', icon: GitCompare, desc: 'Stratified Benchmark & ROC' },
  { id: 'heatmap', label: 'Fraud Heatmap', icon: Compass, desc: '7×24 Spatio-Temporal Matrix' },
  { id: 'whatif', label: 'What-If Simulator', icon: Sliders, desc: 'Counterfactual Risk Sandbox' },
  { id: 'data_quality', label: 'Data Quality', icon: FileCheck2, desc: 'Completeness & Audit Trail' },
  { id: 'datasets', label: 'Dataset Management', icon: Database, desc: 'Upload, Preprocessing & Schema' },
];

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="w-64 bg-[#080C16]/85 backdrop-blur-2xl text-slate-300 flex flex-col shrink-0 border-r border-white/[0.07] shadow-[4px_0_24px_rgba(0,0,0,0.5)] select-none z-30">
      {/* Brand Header */}
      <div className="p-5 border-b border-white/[0.07] flex items-center space-x-3 bg-white/[0.02]">
        <div className="relative">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-cyan-400 border-2 border-[#080C16] shadow-[0_0_8px_#22d3ee]"></span>
        </div>
        <div>
          <div className="flex items-center space-x-1.5">
            <span className="font-extrabold text-lg text-white tracking-tight">Return</span>
            <span className="font-extrabold text-lg bg-gradient-to-r from-blue-400 via-cyan-400 to-indigo-400 bg-clip-text text-transparent">IQ</span>
            <span className="text-[9px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/30 shadow-[0_0_10px_rgba(59,130,246,0.2)]">
              PRO
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium tracking-wide flex items-center space-x-1">
            <span>Fintech Analytics</span>
            <span className="text-blue-400">•</span>
            <span className="text-cyan-400">Glass UI</span>
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
          <span>Analytical Modules</span>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 group cursor-pointer text-left relative overflow-hidden ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/35 via-indigo-600/25 to-violet-600/20 text-white border border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.25)] font-semibold'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200 border border-transparent'
              }`}
            >
              {/* Glowing active left edge accent */}
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-blue-400 via-cyan-400 to-indigo-500 shadow-[0_0_8px_#38bdf8]"></span>
              )}

              <div className="flex items-center space-x-3 min-w-0 pl-1">
                <Icon className={`w-4 h-4 shrink-0 transition-colors ${
                  isActive 
                    ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]' 
                    : 'text-slate-500 group-hover:text-blue-400'
                }`} />
                <div className="truncate">
                  <div className="leading-tight truncate">{item.label}</div>
                  <div className={`text-[10px] leading-tight mt-0.5 truncate font-normal ${
                    isActive ? 'text-blue-200/90' : 'text-slate-500 group-hover:text-slate-400'
                  }`}>
                    {item.desc}
                  </div>
                </div>
              </div>
              <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-all ${
                isActive 
                  ? 'text-cyan-400 translate-x-0.5 opacity-100' 
                  : 'text-slate-600 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5'
              }`} />
            </button>
          );
        })}
      </nav>

      {/* Footer Info / Engine Status */}
      <div className="p-4 border-t border-white/[0.07] bg-[#060A12]/90 text-xs">
        <div className="flex items-center justify-between text-slate-400 mb-2.5">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_#10b981]"></span>
            </span>
            <span className="text-[11px] font-semibold text-slate-200">ML Engines Active</span>
          </div>
          <span className="text-[10px] bg-white/[0.06] px-2 py-0.5 rounded text-blue-300 border border-white/[0.08] font-mono">
            v2.0 Glass
          </span>
        </div>
        <div className="space-y-1.5 text-[11px] text-slate-400">
          <div className="flex items-center justify-between bg-white/[0.02] px-2 py-1 rounded-md border border-white/[0.04]">
            <span className="text-slate-400">IEEE-CIS Fraud:</span>
            <span className="text-emerald-400 font-semibold flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Online</span>
            </span>
          </div>
          <div className="flex items-center justify-between bg-white/[0.02] px-2 py-1 rounded-md border border-white/[0.04]">
            <span className="text-slate-400">Retail Mining:</span>
            <span className="text-cyan-400 font-semibold flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              <span>Online</span>
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
