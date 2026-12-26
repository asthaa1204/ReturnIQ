import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ message = 'Loading analytical data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-cyan-400 mb-4 shadow-[0_0_20px_rgba(6,182,212,0.3)]">
        <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
      </div>
      <h3 className="text-sm font-semibold text-white tracking-wide">{message}</h3>
      <p className="text-xs text-slate-500 mt-1 font-mono">Executing ML pipelines and statistical aggregations...</p>
    </div>
  );
}
