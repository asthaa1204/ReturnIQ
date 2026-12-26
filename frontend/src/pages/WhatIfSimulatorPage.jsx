import React, { useState } from 'react';
import { 
  Sliders, 
  Sparkles, 
  ArrowRight, 
  AlertTriangle, 
  ShieldAlert, 
  ShieldCheck, 
  CheckCircle2, 
  RefreshCw, 
  HelpCircle, 
  Layers, 
  Activity, 
  DollarSign, 
  Clock, 
  CreditCard, 
  TrendingUp, 
  TrendingDown,
  Info
} from 'lucide-react';
import { simulateWhatIf } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';

const PRESETS = [
  {
    name: 'Standard Baseline (Low Risk)',
    desc: 'Typical daytime e-commerce transaction with normal velocity',
    algorithm: 'Random Forest',
    baseline: {
      TransactionAmt: 45.0,
      TransactionHour: 14,
      TransactionDay: 2,
      C1: 1,
      C2: 1,
      ProductCD: 'W',
      card4: 'visa'
    },
    modified: {
      TransactionAmt: 50.0,
      TransactionHour: 15,
      TransactionDay: 2,
      C1: 1,
      C2: 1,
      ProductCD: 'W',
      card4: 'visa'
    }
  },
  {
    name: 'Overnight High-Value Surge',
    desc: 'Late-night high value transaction with velocity spike',
    algorithm: 'Random Forest',
    baseline: {
      TransactionAmt: 55.0,
      TransactionHour: 14,
      TransactionDay: 2,
      C1: 1,
      C2: 1,
      ProductCD: 'W',
      card4: 'visa'
    },
    modified: {
      TransactionAmt: 2850.0,
      TransactionHour: 3,
      TransactionDay: 6,
      C1: 14,
      C2: 18,
      ProductCD: 'C',
      card4: 'discover'
    }
  },
  {
    name: 'Velocity Rapid-Fire Attack',
    desc: 'Moderate amount but massive card-testing frequency spikes',
    algorithm: 'XGBoost',
    baseline: {
      TransactionAmt: 30.0,
      TransactionHour: 11,
      TransactionDay: 1,
      C1: 1,
      C2: 1,
      ProductCD: 'W',
      card4: 'mastercard'
    },
    modified: {
      TransactionAmt: 42.0,
      TransactionHour: 2,
      TransactionDay: 5,
      C1: 48,
      C2: 52,
      ProductCD: 'W',
      card4: 'mastercard'
    }
  },
  {
    name: 'Large Mobile Money Transfer',
    desc: 'Simulating large account drainage pattern',
    algorithm: 'Random Forest',
    baseline: {
      amount: 120.0,
      TransactionHour: 10,
      type: 'PAYMENT',
      oldbalanceOrg: 2000.0,
      newbalanceOrig: 1880.0
    },
    modified: {
      amount: 85000.0,
      TransactionHour: 4,
      type: 'TRANSFER',
      oldbalanceOrg: 85000.0,
      newbalanceOrig: 0.0
    }
  }
];

export default function WhatIfSimulatorPage({ setActivePage }) {
  const [algorithm, setAlgorithm] = useState('Random Forest');
  
  // Baseline Features
  const [baseAmt, setBaseAmt] = useState(45.0);
  const [baseHour, setBaseHour] = useState(14);
  const [baseDay, setBaseDay] = useState(2);
  const [baseC1, setBaseC1] = useState(1);
  const [baseC2, setBaseC2] = useState(1);
  const [baseProd, setBaseProd] = useState('W');
  const [baseCard, setBaseCard] = useState('visa');

  // Modified Features
  const [modAmt, setModAmt] = useState(1850.0);
  const [modHour, setModHour] = useState(3);
  const [modDay, setModDay] = useState(6);
  const [modC1, setModC1] = useState(12);
  const [modC2, setModC2] = useState(15);
  const [modProd, setModProd] = useState('C');
  const [modCard, setModCard] = useState('discover');

  // Simulation State
  const [simulating, setSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [error, setError] = useState(null);

  const applyPreset = (preset) => {
    setAlgorithm(preset.algorithm);
    if (preset.baseline.TransactionAmt !== undefined) {
      setBaseAmt(preset.baseline.TransactionAmt);
      setBaseHour(preset.baseline.TransactionHour);
      setBaseDay(preset.baseline.TransactionDay || 2);
      setBaseC1(preset.baseline.C1 || 1);
      setBaseC2(preset.baseline.C2 || 1);
      setBaseProd(preset.baseline.ProductCD || 'W');
      setBaseCard(preset.baseline.card4 || 'visa');

      setModAmt(preset.modified.TransactionAmt);
      setModHour(preset.modified.TransactionHour);
      setModDay(preset.modified.TransactionDay || 2);
      setModC1(preset.modified.C1 || 1);
      setModC2(preset.modified.C2 || 1);
      setModProd(preset.modified.ProductCD || 'W');
      setModCard(preset.modified.card4 || 'visa');
    }
  };

  const handleRunSimulation = async () => {
    setSimulating(true);
    setError(null);
    try {
      const baseline = {
        TransactionAmt: parseFloat(baseAmt),
        TransactionHour: parseInt(baseHour),
        TransactionDay: parseInt(baseDay),
        C1: parseFloat(baseC1),
        C2: parseFloat(baseC2),
        ProductCD: baseProd,
        card4: baseCard
      };

      const modified = {
        TransactionAmt: parseFloat(modAmt),
        TransactionHour: parseInt(modHour),
        TransactionDay: parseInt(modDay),
        C1: parseFloat(modC1),
        C2: parseFloat(modC2),
        ProductCD: modProd,
        card4: modCard
      };

      const res = await simulateWhatIf(baseline, modified, algorithm);
      setSimulationResult(res);
    } catch (err) {
      console.error('Error running what-if simulation:', err);
      setError(err?.response?.data?.detail || 'Failed to execute counterfactual what-if simulation.');
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-card p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-white/[0.08] relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-purple-400 uppercase tracking-wider mb-1">
            <Sliders className="w-4 h-4" />
            <span>Counterfactual Fraud Sandbox</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            What-If Fraud Risk Simulator
          </h2>
          <p className="text-xs md:text-sm text-slate-400 max-w-2xl mt-1">
            Perform sensitivity analysis and explore model decision boundaries by adjusting transaction attributes. 
            Compare the risk delta between baseline and counterfactual scenarios.
          </p>
        </div>

        {/* Hypothetical Simulation Badge */}
        <div className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Hypothetical Simulation – Original Data Untouched</span>
        </div>
      </div>

      {/* Preset Scenario Selector */}
      <div className="glass-card p-4 rounded-2xl border border-white/[0.08]">
        <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center space-x-2">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Quick Preset Scenarios</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRESETS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => applyPreset(p)}
              className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] hover:border-cyan-500/30 text-left transition-all cursor-pointer group"
            >
              <div className="text-xs font-bold text-white group-hover:text-cyan-300 flex items-center justify-between">
                <span>{p.name}</span>
                <span className="text-[10px] text-slate-400 font-mono px-1.5 py-0.5 rounded bg-white/[0.05]">{p.algorithm}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">{p.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Dual Simulation Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Baseline Transaction Card */}
        <div className="glass-card p-5 rounded-2xl border border-white/[0.08] space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Baseline Scenario (Reference)</span>
              </h3>
              <p className="text-[11px] text-slate-400">Baseline transaction state prior to modification</p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              Reference State
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 flex justify-between">
                <span>Transaction Amount ($)</span>
                <span className="font-mono text-white font-semibold">${baseAmt}</span>
              </label>
              <input
                type="range"
                min="5"
                max="5000"
                step="5"
                value={baseAmt}
                onChange={(e) => setBaseAmt(parseFloat(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 flex justify-between">
                  <span>Hour (0-23)</span>
                  <span className="font-mono text-white">{baseHour}:00</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="23"
                  value={baseHour}
                  onChange={(e) => setBaseHour(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 flex justify-between">
                  <span>Day (0-6)</span>
                  <span className="font-mono text-white">Day {baseDay}</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="6"
                  value={baseDay}
                  onChange={(e) => setBaseDay(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 flex justify-between">
                  <span>Velocity C1</span>
                  <span className="font-mono text-white">{baseC1}</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={baseC1}
                  onChange={(e) => setBaseC1(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 flex justify-between">
                  <span>Velocity C2</span>
                  <span className="font-mono text-white">{baseC2}</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={baseC2}
                  onChange={(e) => setBaseC2(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Product Code</label>
                <select
                  value={baseProd}
                  onChange={(e) => setBaseProd(e.target.value)}
                  className="w-full bg-slate-900 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="W">W (Web / Standard Retail)</option>
                  <option value="C">C (Cross-Border / High Risk)</option>
                  <option value="R">R (Return / Refund)</option>
                  <option value="H">H (High Value Transfer)</option>
                  <option value="S">S (Subscription)</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Card Network</label>
                <select
                  value={baseCard}
                  onChange={(e) => setBaseCard(e.target.value)}
                  className="w-full bg-slate-900 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="visa">Visa</option>
                  <option value="mastercard">MasterCard</option>
                  <option value="discover">Discover</option>
                  <option value="american express">American Express</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Counterfactual (Modified) Transaction Card */}
        <div className="glass-card p-5 rounded-2xl border border-purple-500/30 space-y-4 relative">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-purple-400" />
                <span>Modified Scenario (Counterfactual)</span>
              </h3>
              <p className="text-[11px] text-slate-400">Perturbed parameters to evaluate model reaction</p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
              Perturbed State
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 flex justify-between">
                <span>Modified Amount ($)</span>
                <span className={`font-mono font-semibold ${modAmt !== baseAmt ? 'text-purple-300' : 'text-white'}`}>
                  ${modAmt} {modAmt !== baseAmt && `(${modAmt > baseAmt ? '+' : ''}${(modAmt - baseAmt).toFixed(0)})`}
                </span>
              </label>
              <input
                type="range"
                min="5"
                max="5000"
                step="5"
                value={modAmt}
                onChange={(e) => setModAmt(parseFloat(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 flex justify-between">
                  <span>Modified Hour</span>
                  <span className={`font-mono ${modHour !== baseHour ? 'text-purple-300' : 'text-white'}`}>
                    {modHour}:00
                  </span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="23"
                  value={modHour}
                  onChange={(e) => setModHour(parseInt(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 flex justify-between">
                  <span>Modified Day</span>
                  <span className={`font-mono ${modDay !== baseDay ? 'text-purple-300' : 'text-white'}`}>
                    Day {modDay}
                  </span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="6"
                  value={modDay}
                  onChange={(e) => setModDay(parseInt(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 flex justify-between">
                  <span>Modified C1</span>
                  <span className={`font-mono ${modC1 !== baseC1 ? 'text-purple-300' : 'text-white'}`}>
                    {modC1}
                  </span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={modC1}
                  onChange={(e) => setModC1(parseInt(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 flex justify-between">
                  <span>Modified C2</span>
                  <span className={`font-mono ${modC2 !== baseC2 ? 'text-purple-300' : 'text-white'}`}>
                    {modC2}
                  </span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={modC2}
                  onChange={(e) => setModC2(parseInt(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Product Code</label>
                <select
                  value={modProd}
                  onChange={(e) => setModProd(e.target.value)}
                  className="w-full bg-slate-900 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="W">W (Web / Standard Retail)</option>
                  <option value="C">C (Cross-Border / High Risk)</option>
                  <option value="R">R (Return / Refund)</option>
                  <option value="H">H (High Value Transfer)</option>
                  <option value="S">S (Subscription)</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Card Network</label>
                <select
                  value={modCard}
                  onChange={(e) => setModCard(e.target.value)}
                  className="w-full bg-slate-900 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="visa">Visa</option>
                  <option value="mastercard">MasterCard</option>
                  <option value="discover">Discover</option>
                  <option value="american express">American Express</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Control Bar & Trigger */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl glass-card border border-white/[0.08]">
        <div className="flex items-center space-x-3">
          <span className="text-xs text-slate-400 font-medium">Evaluation Model:</span>
          <select
            value={algorithm}
            onChange={(e) => setAlgorithm(e.target.value)}
            className="bg-slate-900 border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-cyan-400 font-semibold cursor-pointer"
          >
            <option value="Random Forest">Random Forest (Ensemble)</option>
            <option value="XGBoost">XGBoost (Gradient Boosted Trees)</option>
            <option value="Logistic Regression">Logistic Regression (Linear)</option>
          </select>
        </div>

        <button
          onClick={handleRunSimulation}
          disabled={simulating}
          className="w-full sm:w-auto flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-bold shadow-[0_0_20px_rgba(139,92,246,0.35)] transition-all cursor-pointer disabled:opacity-50"
        >
          {simulating ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Simulating Model Inferences...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Simulate What-If Counterfactual</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Simulation Results Comparison Panel */}
      {simulationResult && (() => {
        const bPred = simulationResult.baseline || simulationResult.baseline_prediction || {};
        const mPred = simulationResult.modified || simulationResult.modified_prediction || {};
        const deltaRisk = simulationResult.delta_risk_score !== undefined 
          ? simulationResult.delta_risk_score 
          : (simulationResult.risk_shift?.delta ? +(simulationResult.risk_shift.delta * 100).toFixed(1) : 0);
        const explanationText = simulationResult.plain_language_impact || simulationResult.explanation;
        const bScore = bPred.risk_score !== undefined ? bPred.risk_score : (bPred.fraud_probability !== undefined ? +(bPred.fraud_probability * 100).toFixed(1) : 0);
        const mScore = mPred.risk_score !== undefined ? mPred.risk_score : (mPred.fraud_probability !== undefined ? +(mPred.fraud_probability * 100).toFixed(1) : 0);

        return (
          <div className="glass-card p-6 rounded-2xl border border-white/[0.08] space-y-6">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <Activity className="w-5 h-5 text-purple-400" />
                  <span>Simulation Outcome: Risk Delta Analysis</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Model: <strong className="text-white">{simulationResult.algorithm}</strong> — Counterfactual Shift Response
                </p>
              </div>

              {/* Risk Delta Badge */}
              <div className={`px-4 py-2 rounded-xl border flex items-center space-x-2 ${
                deltaRisk > 0
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}>
                {deltaRisk > 0 ? (
                  <TrendingUp className="w-4 h-4 text-rose-400" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-emerald-400" />
                )}
                <span className="text-sm font-bold font-mono">
                  {deltaRisk > 0 ? '+' : ''}
                  {deltaRisk}%
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Risk Shift
                </span>
              </div>
            </div>

            {/* Outcome Comparison Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Baseline Outcome */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Baseline Assessment</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    bPred.prediction === 1 || bPred.prediction_label === 'Fraud' || bPred.is_fraud
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {bPred.prediction_label || (bPred.prediction === 1 ? 'Fraud' : 'Legitimate')}
                  </span>
                </div>
                <div className="flex items-baseline space-x-2">
                  <span className="text-3xl font-extrabold text-white font-mono">
                    {bScore}%
                  </span>
                  <span className="text-xs text-slate-400">Fraud Risk Score</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Risk Level: <strong className="text-slate-200">{bPred.risk_level || bPred.risk_tier || 'Normal'}</strong>
                </p>
              </div>

              {/* Modified Outcome */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Hypothetical Assessment</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    mPred.prediction === 1 || mPred.prediction_label === 'Fraud' || mPred.is_fraud
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {mPred.prediction_label || (mPred.prediction === 1 ? 'Fraud' : 'Legitimate')}
                  </span>
                </div>
                <div className="flex items-baseline space-x-2">
                  <span className={`text-3xl font-extrabold font-mono ${
                    mPred.prediction === 1 || mScore > 50 ? 'text-rose-400' : 'text-cyan-400'
                  }`}>
                    {mScore}%
                  </span>
                  <span className="text-xs text-slate-400">Fraud Risk Score</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Risk Level: <strong className="text-slate-200">{mPred.risk_level || mPred.risk_tier || 'Normal'}</strong>
                </p>
              </div>
            </div>

            {/* Natural Language Explanation of Impact */}
            {explanationText && (
              <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-500/20 text-xs text-slate-200 leading-relaxed">
                <strong className="text-cyan-300 block mb-1">Analytical Interpretation:</strong>
                {explanationText}
              </div>
            )}

            {/* Changed Attributes Breakdown Table */}
            {simulationResult.changed_attributes && simulationResult.changed_attributes.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Altered Parameters & Sensitivity Attribution
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/[0.03] text-slate-400 border-b border-white/[0.08] uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="py-2.5 px-3">Attribute</th>
                        <th className="py-2.5 px-3">Baseline Value</th>
                        <th className="py-2.5 px-3">Modified Value</th>
                        <th className="py-2.5 px-3">Directional Shift</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {simulationResult.changed_attributes.map((attr, idx) => {
                        const name = attr.attribute || attr.feature;
                        const bVal = attr.baseline_value !== undefined ? attr.baseline_value : attr.baseline_val;
                        const mVal = attr.modified_value !== undefined ? attr.modified_value : attr.modified_val;
                        const dir = attr.change_direction || attr.influence || 'Modified';

                        return (
                          <tr key={idx} className="hover:bg-white/[0.01]">
                            <td className="py-2.5 px-3 font-mono font-semibold text-white">{name}</td>
                            <td className="py-2.5 px-3 font-mono text-slate-400">{String(bVal)}</td>
                            <td className="py-2.5 px-3 font-mono text-purple-300">{String(mVal)}</td>
                            <td className="py-2.5 px-3">
                              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                                dir === 'Increased' || dir === 'increased'
                                  ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                                  : dir === 'decreased'
                                  ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                                  : 'bg-white/[0.05] text-slate-400'
                              }`}>
                                {dir}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}