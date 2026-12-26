import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  HelpCircle, 
  CheckCircle2, 
  Layers, 
  TrendingUp, 
  Cpu, 
  X, 
  ArrowRight,
  Database,
  ShieldCheck,
  RefreshCw,
  Search
} from 'lucide-react';
import { askQuestion, getSuggestedQuestions } from '../api';

export default function AskReturnIQ({ onNavigatePage, onExplainTransaction }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [suggestedQuestions, setSuggestedQuestions] = useState([
    "How does the system detect fraud?",
    "What are the model's precision, recall and F1-score?",
    "Which features contribute most to fraud predictions?",
    "How many fraudulent transactions were detected?",
    "Why was a transaction marked suspicious?",
    "What are the main return and cancellation trends?",
    "Which products have the highest cancellation indicators?",
    "What are the customer segments?"
  ]);

  useEffect(() => {
    getSuggestedQuestions()
      .then(res => {
        if (res?.suggested_questions?.length) {
          setSuggestedQuestions(res.suggested_questions);
        }
      })
      .catch(() => {});
  }, []);

  const handleAsk = async (questionText) => {
    const q = (questionText || query).trim();
    if (!q) return;

    try {
      setLoading(true);
      setError(null);
      setQuery(q);
      const res = await askQuestion(q);
      setResponse(res);
    } catch (err) {
      console.error(err);
      setError('Unable to answer question. Please verify your query or check system status.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAsk();
    }
  };

  return (
    <div className="glass-card rounded-3xl p-6 md:p-8 space-y-6 border border-blue-500/20 shadow-[0_10px_40px_rgba(0,0,0,0.4)] relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 relative z-10">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500/25 to-purple-500/25 border border-blue-400/30 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Sparkles className="w-5 h-5 text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-lg font-bold text-white tracking-wide">
                Ask ReturnIQ
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                Ground-Truth Intelligence
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Ask questions answered strictly with live dataset analytics and model performance metrics. Zero hallucinations.
            </p>
          </div>
        </div>

        {response && (
          <button
            onClick={() => { setResponse(null); setQuery(''); }}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white text-xs border border-white/5 transition-all self-start md:self-auto cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear Answer</span>
          </button>
        )}
      </div>

      {/* Query Input Box */}
      <div className="relative z-10">
        <div className="flex items-center space-x-2 p-1.5 rounded-2xl bg-slate-900/80 border border-white/10 focus-within:border-cyan-400/50 shadow-[0_4px_20px_rgba(0,0,0,0.5)] transition-all">
          <Search className="w-5 h-5 text-slate-400 ml-3 flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything (e.g. 'What is the model precision and recall?' or 'Which products have the highest cancellation indicators?')..."
            className="w-full bg-transparent border-none text-slate-100 placeholder-slate-500 text-sm focus:outline-none px-2 py-2"
          />
          <button
            onClick={() => handleAsk()}
            disabled={loading || !query.trim()}
            className="flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)] transition-all cursor-pointer flex-shrink-0"
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{loading ? 'Analyzing...' : 'Ask'}</span>
          </button>
        </div>
      </div>

      {/* Suggested Question Pills */}
      <div className="space-y-2 relative z-10">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center space-x-1">
          <HelpCircle className="w-3 h-3 text-cyan-400" />
          <span>Recommended Queries</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {suggestedQuestions.map((qText, i) => (
            <button
              key={i}
              onClick={() => handleAsk(qText)}
              className="text-xs px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-cyan-300 border border-white/5 hover:border-cyan-500/30 transition-all text-left cursor-pointer"
            >
              {qText}
            </button>
          ))}
        </div>
      </div>

      {/* Answer Display */}
      {loading && (
        <div className="py-12 flex flex-col items-center justify-center space-y-3 relative z-10">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin shadow-[0_0_12px_rgba(6,182,212,0.4)]" />
          <p className="text-xs text-slate-400 font-medium">Querying analytics engine & model artifacts...</p>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs relative z-10">
          {error}
        </div>
      )}

      {response && !loading && (
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-white/10 space-y-5 relative z-10 animate-fade-in shadow-inner">
          {/* Header of Answer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/5">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
              <h4 className="text-base font-bold text-white">{response.title}</h4>
            </div>
            <div className="flex items-center space-x-2 text-[11px] text-slate-400">
              <Database className="w-3 h-3 text-slate-500" />
              <span>Source: <strong className="text-slate-300">{response.source}</strong></span>
            </div>
          </div>

          {/* Metric Highlights Pills */}
          {response.metrics && response.metrics.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {response.metrics.map((m, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">{m.label}</span>
                  <span className="text-base font-bold text-cyan-300 mt-0.5 block">{m.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Markdown Content formatting */}
          <div className="text-sm text-slate-200 leading-relaxed space-y-2 whitespace-pre-wrap font-sans">
            {response.answer}
          </div>

          {/* Follow-up Suggestions & Related page link */}
          <div className="pt-3 border-t border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            {response.suggested_questions && response.suggested_questions.length > 0 && (
              <div className="flex items-center space-x-2 flex-wrap gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Follow-up:</span>
                {response.suggested_questions.slice(0, 3).map((sq, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAsk(sq)}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white border border-white/5 transition-all cursor-pointer"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            )}

            {response.related_page && onNavigatePage && (
              <button
                onClick={() => onNavigatePage(response.related_page)}
                className="inline-flex items-center space-x-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition-colors cursor-pointer self-start md:self-auto"
              >
                <span>Go to {response.related_page}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}