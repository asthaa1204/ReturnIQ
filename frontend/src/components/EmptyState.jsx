import React from 'react';
import { Database, UploadCloud, Sparkles } from 'lucide-react';

export default function EmptyState({ 
  title = "No Dataset Available", 
  description = "Please upload or generate a dataset to compute this analysis.",
  actionLabel = "Go to Dataset Management",
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  isSecondaryLoading = false
}) {
  return (
    <div className="glass-card rounded-2xl p-10 text-center max-w-lg mx-auto my-8 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4 shadow-[0_0_20px_rgba(6,182,212,0.25)]">
        <Database className="w-7 h-7" />
      </div>
      <h3 className="text-base font-bold text-white tracking-tight">{title}</h3>
      <p className="text-xs text-slate-400 mt-2 leading-relaxed max-w-md mx-auto">{description}</p>
      
      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
        {onSecondaryAction && (
          <button
            onClick={onSecondaryAction}
            disabled={isSecondaryLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-cyan-300" />
            <span>{isSecondaryLoading ? 'Generating Demonstration Data...' : secondaryActionLabel || 'Load Sample Data'}</span>
          </button>
        )}
        
        {onAction && (
          <button
            onClick={onAction}
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl border border-white/10 hover:bg-white/[0.08] text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-slate-400" />
            <span>{actionLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
