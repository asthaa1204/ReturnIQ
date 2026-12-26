import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Cpu, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  BarChart2, 
  Zap, 
  HelpCircle,
  Play,
  Sliders,
  Sparkles,
  ArrowRight,
  Info,
  BookOpen,
  FileSearch,
  Eye,
  TrendingDown,
  TrendingUp,
  Layers
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import { 
  getFraudModels, 
  trainFraudModel, 
  predictFraud, 
  getSampleFeatures,
  getFlaggedTransactions,
  explainPrediction,
  explainTransaction
} from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ExplainPredictionModal from '../components/ExplainPredictionModal';

const COLOR_CYAN = '#06B6D4';
const COLOR_BLUE = '#3B82F6';
const COLOR_PURPLE = '#8B5CF6';

export default function FraudDetectionPage({ setActivePage }) {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [training, setTraining] = useState(false);
  const [algorithm, setAlgorithm] = useState('Random Forest');
  const [testSplit, setTestSplit] = useState(0.2);

  // Live Prediction Form state
  const [sampleFeatures, setSampleFeatures] = useState(null);
  const [inputAmt, setInputAmt] = useState(150.0);
  const [inputProd, setInputProd] = useState('W');
  const [inputCard, setInputCard] = useState('visa');
  const [inputHour, setInputHour] = useState(14);
  const [inputC1, setInputC1] = useState(1);
  const [predictionResult, setPredictionResult] = useState(null);
  const [predicting, setPredicting] = useState(false);

  // Flagged Transactions & Explanation state
  const [flaggedTransactions, setFlaggedTransactions] = useState([]);
  const [explainModalOpen, setExplainModalOpen] = useState(false);
  const [explanationData, setExplanationData] = useState(null);
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationError, setExplanationError] = useState(null);

  const fetchModels = async () => {
    try {
      setLoading(true);
      const [res, samples, flagged] = await Promise.all([
        getFraudModels(),
        getSampleFeatures().catch(() => null),
        getFlaggedTransactions('Random Forest', 10).catch(() => [])
      ]);
      setModels(res || []);
      if (res && res.length > 0) {
        setSelectedModel(res[0]);
      }
      setSampleFeatures(samples);
      setFlaggedTransactions(flagged || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExplainCurrentPrediction = async () => {
    if (!predictionResult) return;
    try {
      setExplainModalOpen(true);
      setExplanationLoading(true);
      setExplanationError(null);
      const payload = {
        TransactionAmt: parseFloat(inputAmt) || 0,
        ProductCD: inputProd,
        card4: inputCard,
        TransactionHour: parseInt(inputHour) || 12,
        C1: parseInt(inputC1) || 1
      };
      const res = await explainPrediction(payload, selectedModel?.algorithm || 'Random Forest');
      setExplanationData(res);
    } catch (err) {
      console.error(err);
      setExplanationError('Failed to compute SHAP explanation for the current simulated transaction.');
    } finally {
      setExplanationLoading(false);
    }
  };

  const handleExplainFlaggedTx = async (txId) => {
    try {
      setExplainModalOpen(true);
      setExplanationLoading(true);
      setExplanationError(null);
      const res = await explainTransaction(txId, selectedModel?.algorithm || 'Random Forest');
      setExplanationData(res);
    } catch (err) {
      console.error(err);
      setExplanationError(`Could not generate SHAP explanation for transaction #${txId}. Model may need retraining or row is outside active fraud dataset.`);
    } finally {
      setExplanationLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const handleTrain = async () => {
    try {
      setTraining(true);
      const res = await trainFraudModel({
        algorithm,
        test_size: parseFloat(testSplit),
        random_state: 42
      });
      await fetchModels();
      if (res && res.result) {
        setSelectedModel(res.result);
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to train fraud model.');
    } finally {
      setTraining(false);
    }
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    if (!selectedModel) return;
    try {
      setPredicting(true);
      const payload = {
        TransactionAmt: parseFloat(inputAmt) || 0,
        ProductCD: inputProd,
        card4: inputCard,
        TransactionHour: parseInt(inputHour) || 12,
        C1: parseInt(inputC1) || 1
      };
      const res = await predictFraud(payload, selectedModel.algorithm);
      setPredictionResult(res);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || 'Inference failed.');
    } finally {
      setPredicting(false);
    }
  };

  const loadPreset = (type) => {
    if (type === 'fraud') {
      setInputAmt(2450.0);
      setInputProd('C');
      setInputCard('mastercard');
      setInputHour(3);
      setInputC1(14);
    } else {
      setInputAmt(48.20);
      setInputProd('W');
      setInputCard('visa');
      setInputHour(15);
      setInputC1(1);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading Fraud Detection Models and Metrics..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Distinction Header Callout */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-cyan-400 flex items-start space-x-3.5">
        <HelpCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-white font-semibold">Methodological Integrity:</strong> Supervised classification models (<strong>Logistic Regression</strong>, <strong>Random Forest</strong>) are trained and benchmarked against ground-truth labelled fraud transactions from IEEE-CIS. In contrast, <strong>Isolation Forest</strong> performs unsupervised anomaly detection.
          <div className="mt-1 text-slate-400 font-medium">
            * Note: Retail transactions with negative quantities or 'C' prefixes are operational cancellation indicators and are never automatically treated as fraud.
          </div>
        </div>
      </div>

      {/* Model Training & Selection Bar */}
      <div className="glass-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Train Machine Learning Fraud Model</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Select an algorithm and test split ratio to train and benchmark on the cleaned IEEE-CIS dataset.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Algorithm</label>
              <select
                value={algorithm}
                onChange={(e) => setAlgorithm(e.target.value)}
                className="text-xs font-semibold px-3 py-2 border border-white/10 rounded-xl bg-[#0F172A] text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="Random Forest">Random Forest Classifier</option>
                <option value="Logistic Regression">Logistic Regression</option>
                <option value="Isolation Forest">Isolation Forest (Anomaly Detection)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Test Split</label>
              <select
                value={testSplit}
                onChange={(e) => setTestSplit(e.target.value)}
                className="text-xs font-semibold px-3 py-2 border border-white/10 rounded-xl bg-[#0F172A] text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="0.2">80% Train / 20% Test</option>
                <option value="0.25">75% Train / 25% Test</option>
                <option value="0.3">70% Train / 30% Test</option>
              </select>
            </div>

            <button
              onClick={handleTrain}
              disabled={training}
              className="mt-4 lg:mt-0 flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all cursor-pointer disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 fill-current ${training ? 'animate-pulse' : ''}`} />
              <span>{training ? 'Training Model...' : 'Train Model'}</span>
            </button>
          </div>
        </div>

        {/* Trained Models Switcher Tabs */}
        {models.length > 0 && (
          <div className="pt-4 border-t border-white/[0.06] flex items-center space-x-2 overflow-x-auto">
            <span className="text-xs font-semibold text-slate-400 mr-2 shrink-0">Evaluated Models:</span>
            {models.map((m) => {
              const isSelected = selectedModel?.id === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedModel(m)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600/35 text-cyan-300 border border-blue-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                      : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.06]'
                  }`}
                >
                  {m.algorithm} ({m.model_type === 'supervised_classification' ? 'Supervised' : 'Anomaly'})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {models.length === 0 ? (
        <EmptyState
          title="No Models Trained Yet"
          description="Train a Logistic Regression, Random Forest or Isolation Forest model on the IEEE-CIS Fraud Detection dataset."
          actionLabel="Go to Dataset Management"
          onAction={() => setActivePage('datasets')}
        />
      ) : selectedModel && (
        <div className="space-y-6">
          {/* Evaluation Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="glass-card rounded-2xl p-4.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Accuracy</span>
              <div className="text-xl font-bold text-white mt-1 font-mono">
                {(selectedModel.accuracy * 100).toFixed(2)}%
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Overall correctness</p>
            </div>

            <div className="glass-card rounded-2xl p-4.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Precision</span>
              <div className="text-xl font-bold text-cyan-400 mt-1 font-mono">
                {(selectedModel.precision * 100).toFixed(2)}%
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">TP / (TP + FP)</p>
            </div>

            <div className="glass-card rounded-2xl p-4.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recall</span>
              <div className="text-xl font-bold text-indigo-400 mt-1 font-mono">
                {(selectedModel.recall * 100).toFixed(2)}%
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Coverage of fraud events</p>
            </div>

            <div className="glass-card rounded-2xl p-4.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">F1-Score</span>
              <div className="text-xl font-bold text-emerald-400 mt-1 font-mono">
                {(selectedModel.f1_score * 100).toFixed(2)}%
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Harmonic mean</p>
            </div>

            <div className="glass-card rounded-2xl p-4.5 col-span-2 md:col-span-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">ROC-AUC</span>
              <div className="text-xl font-bold text-purple-400 mt-1 font-mono">
                {selectedModel.roc_auc?.toFixed(4) || "N/A"}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Discrimination</p>
            </div>
          </div>

          {/* Confusion Matrix & ROC Curve */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Confusion Matrix */}
            <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Confusion Matrix Evaluation</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Evaluated on {selectedModel.test_size.toLocaleString()} held-out validation samples.
                </p>
              </div>

              {selectedModel.confusion_matrix && (
                <div className="my-6">
                  <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">True Negatives</span>
                      <div className="text-2xl font-bold text-white mt-1 font-mono">
                        {selectedModel.confusion_matrix[0][0]?.toLocaleString()}
                      </div>
                      <span className="text-[10px] text-emerald-300">Correct Legitimate</span>
                    </div>

                    <div className="p-4 bg-amber-500/10 border border-amber-500/25 rounded-xl text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">False Positives</span>
                      <div className="text-2xl font-bold text-white mt-1 font-mono">
                        {selectedModel.confusion_matrix[0][1]?.toLocaleString()}
                      </div>
                      <span className="text-[10px] text-amber-300">Type I (False Alarms)</span>
                    </div>

                    <div className="p-4 bg-rose-500/10 border border-rose-500/25 rounded-xl text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">False Negatives</span>
                      <div className="text-2xl font-bold text-white mt-1 font-mono">
                        {selectedModel.confusion_matrix[1][0]?.toLocaleString()}
                      </div>
                      <span className="text-[10px] text-rose-300">Type II (Missed Fraud)</span>
                    </div>

                    <div className="p-4 bg-cyan-500/10 border border-cyan-500/25 rounded-xl text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">True Positives</span>
                      <div className="text-2xl font-bold text-white mt-1 font-mono">
                        {selectedModel.confusion_matrix[1][1]?.toLocaleString()}
                      </div>
                      <span className="text-[10px] text-cyan-300">Correctly Caught Fraud</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="text-[11px] text-slate-400 bg-white/[0.02] p-2.5 rounded-xl border border-white/[0.06]">
                Evaluation Split: <strong className="text-slate-200">{selectedModel.train_size.toLocaleString()}</strong> train rows · <strong className="text-slate-200">{selectedModel.test_size.toLocaleString()}</strong> test rows
              </div>
            </div>

            {/* ROC Curve Chart */}
            <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">ROC Curve (Receiver Operating Characteristic)</h3>
                <p className="text-xs text-slate-400 mt-0.5">True Positive Rate vs False Positive Rate discrimination threshold.</p>
              </div>

              <div className="h-64 w-full my-2">
                {selectedModel.parameters?.roc_curve?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={selectedModel.parameters.roc_curve} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                      <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 10, fill: '#94A3B8' }} label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -5, fontSize: 10, fill: '#94A3B8' }} />
                      <YAxis dataKey="tpr" type="number" domain={[0, 1]} tick={{ fontSize: 10, fill: '#94A3B8' }} label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#94A3B8' }} />
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const p = payload[0].payload;
                            return (
                              <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2 rounded-xl text-xs border border-white/10 shadow-2xl">
                                <div>TPR: <strong className="text-cyan-400">{p.tpr?.toFixed(3)}</strong></div>
                                <div>FPR: <strong className="text-slate-400">{p.fpr?.toFixed(3)}</strong></div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Line type="monotone" dataKey="tpr" stroke={COLOR_CYAN} strokeWidth={2.5} dot={false} name="Model ROC" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                    ROC data not available
                  </div>
                )}
              </div>

              <div className="text-xs font-semibold text-slate-300 flex items-center justify-between pt-2 border-t border-white/[0.06]">
                <span>Calculated ROC-AUC Score</span>
                <span className="text-cyan-400 font-bold font-mono">{selectedModel.roc_auc?.toFixed(4) || "N/A"}</span>
              </div>
            </div>
          </div>

          {/* Feature Importance / Coefficients */}
          {selectedModel.feature_importance?.length > 0 && (
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white mb-1">Top Informative Features / Importance Coefficients</h3>
              <p className="text-xs text-slate-400 mb-4">Ranked statistical influence on model fraud classification decisions.</p>

              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={selectedModel.feature_importance} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                    <XAxis dataKey="feature" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const p = payload[0].payload;
                          return (
                            <div className="bg-[#0B1120]/95 backdrop-blur-xl text-white p-2 rounded-xl text-xs border border-white/10 shadow-2xl">
                              <span className="text-slate-400">{p.feature}: </span>
                              <span className="font-bold text-cyan-400">{p.importance?.toFixed(4)}</span>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="importance" name="Importance Score" fill={COLOR_PURPLE} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Model Performance Explanation Guide */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center space-x-2 text-cyan-300 font-bold text-sm tracking-wide">
              <BookOpen className="w-4 h-4 text-cyan-400" />
              <span>Model Performance & Evaluation Guide</span>
            </div>
            <p className="text-xs text-slate-400">
              Understanding fraud detection evaluation metrics and how the model balances false alarms with detection coverage.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Accuracy</span>
                  <span className="text-[10px] text-cyan-400 font-mono">{(selectedModel.accuracy * 100).toFixed(1)}%</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Overall ratio of correct predictions (both fraud and legitimate). In highly imbalanced fraud datasets, accuracy alone can be misleading because non-fraud dominates.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Precision</span>
                  <span className="text-[10px] text-blue-400 font-mono">{(selectedModel.precision * 100).toFixed(1)}%</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Of all transactions predicted as fraud, what fraction were actually fraudulent: <em>TP / (TP + FP)</em>. High precision means minimal false alarms for legitimate users.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Recall (Sensitivity)</span>
                  <span className="text-[10px] text-indigo-400 font-mono">{(selectedModel.recall * 100).toFixed(1)}%</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Of all actual fraud occurrences, what fraction the model successfully identified: <em>TP / (TP + FN)</em>. Crucial for catching financial fraud before losses mount.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">F1-Score</span>
                  <span className="text-[10px] text-emerald-400 font-mono">{(selectedModel.f1_score * 100).toFixed(1)}%</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Harmonic mean of Precision and Recall. Provides the gold-standard single summary metric when balancing missed fraud against customer friction.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">ROC-AUC</span>
                  <span className="text-[10px] text-purple-400 font-mono">{selectedModel.roc_auc?.toFixed(3)}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Area Under the ROC Curve. Measures the model's ability to rank fraud above non-fraud across all classification thresholds (1.0 = perfect separation, 0.5 = random guessing).
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Confusion Matrix</span>
                  <span className="text-[10px] text-rose-400 font-mono">2x2 Matrix</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Tabulates True Negatives (legitimate cleared), False Positives (false alarms), False Negatives (missed fraud), and True Positives (caught fraud).
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Live Transaction Predictor */}
          <div className="glass-card rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>Real-Time Fraud Risk Scoring Simulator</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Simulate live transaction attributes to calculate fraud probability using the active <strong>{selectedModel.algorithm}</strong> model.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[11px] text-slate-400 font-medium">Presets:</span>
                <button
                  type="button"
                  onClick={() => loadPreset('normal')}
                  className="px-2.5 py-1 text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/25 cursor-pointer transition-colors"
                >
                  Standard Case
                </button>
                <button
                  type="button"
                  onClick={() => loadPreset('fraud')}
                  className="px-2.5 py-1 text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30 rounded-lg hover:bg-rose-500/25 cursor-pointer transition-colors"
                >
                  High-Risk Case
                </button>
              </div>
            </div>

            <form onSubmit={handlePredict} className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Transaction Amt ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={inputAmt}
                  onChange={(e) => setInputAmt(e.target.value)}
                  className="w-full text-xs font-mono p-2.5 border border-white/10 rounded-xl bg-white/[0.04] text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Product Code</label>
                <select
                  value={inputProd}
                  onChange={(e) => setInputProd(e.target.value)}
                  className="w-full text-xs p-2.5 border border-white/10 rounded-xl bg-[#0F172A] text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="W">W (Standard Web)</option>
                  <option value="C">C (Cross-border / Electronic)</option>
                  <option value="R">R (Retail Direct)</option>
                  <option value="H">H (High Value)</option>
                  <option value="S">S (Service)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Card Network</label>
                <select
                  value={inputCard}
                  onChange={(e) => setInputCard(e.target.value)}
                  className="w-full text-xs p-2.5 border border-white/10 rounded-xl bg-[#0F172A] text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="visa">Visa</option>
                  <option value="mastercard">MasterCard</option>
                  <option value="american express">American Express</option>
                  <option value="discover">Discover</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Transaction Hour (0-23)</label>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={inputHour}
                  onChange={(e) => setInputHour(e.target.value)}
                  className="w-full text-xs font-mono p-2.5 border border-white/10 rounded-xl bg-white/[0.04] text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={predicting}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all cursor-pointer disabled:opacity-50"
                >
                  {predicting ? 'Scoring...' : 'Score Transaction'}
                </button>
              </div>
            </form>

            {/* Inference Outcome Result */}
            {predictionResult && (
              <div className={`mt-6 p-4 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-4 transition-all ${
                predictionResult.prediction === 1 
                  ? 'bg-rose-500/15 border-rose-500/30 text-rose-200' 
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
              }`}>
                <div className="flex items-center space-x-3">
                  {predictionResult.prediction === 1 ? (
                    <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold text-sm">
                      Model Decision: {predictionResult.prediction_label}
                    </div>
                    <div className="text-xs opacity-80 mt-0.5">
                      Evaluated via {predictionResult.algorithm}
                      {predictionResult.is_anomaly !== null && ` · Outlier Anomaly Flag: ${predictionResult.is_anomaly ? 'TRUE' : 'FALSE'}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">Fraud Probability</span>
                    <div className="text-lg font-bold font-mono">
                      {(predictionResult.fraud_probability * 100).toFixed(1)}%
                    </div>
                  </div>
                  <span className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    predictionResult.risk_level === 'High Risk'
                      ? 'bg-rose-500/30 text-rose-200 border border-rose-500/40'
                      : predictionResult.risk_level === 'Medium Risk'
                      ? 'bg-amber-500/30 text-amber-200 border border-amber-500/40'
                      : 'bg-emerald-500/30 text-emerald-200 border border-emerald-500/40'
                  }`}>
                    {predictionResult.risk_level}
                  </span>

                  <button
                    type="button"
                    onClick={handleExplainCurrentPrediction}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-xs font-semibold shadow-[0_0_12px_rgba(59,130,246,0.3)] transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Explain Prediction (SHAP)</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Flagged Suspicious Transactions Table */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  <span>Flagged Suspicious Transactions (Active Dataset)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  High-risk transactions identified by the trained fraud detection model. Click any record to inspect individual SHAP contributions.
                </p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20 font-semibold self-start sm:self-auto">
                {flaggedTransactions.length} Flagged Cases
              </span>
            </div>

            {flaggedTransactions.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-white/[0.04] text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10 font-semibold">
                    <tr>
                      <th className="py-3 px-4">Transaction ID</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Product Code</th>
                      <th className="py-3 px-4">Model Risk Score</th>
                      <th className="py-3 px-4">Risk Level</th>
                      <th className="py-3 px-4">Top Influencing Signals</th>
                      <th className="py-3 px-4 text-right">Explainability Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {flaggedTransactions.map((tx, idx) => (
                      <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4 font-bold text-white">#{tx.transaction_id}</td>
                        <td className="py-3 px-4 text-cyan-300">${tx.amount?.toFixed(2)}</td>
                        <td className="py-3 px-4 font-sans">
                          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 text-[11px]">
                            {tx.product_code}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-rose-400">{tx.risk_score}%</td>
                        <td className="py-3 px-4 font-sans">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            tx.risk_score >= 70 ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                            tx.risk_score >= 30 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-300'
                          }`}>
                            {tx.risk_level}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-sans text-slate-400 text-[11px]">
                          {tx.top_features?.join(', ') || 'Velocity, Amount, Hour'}
                        </td>
                        <td className="py-3 px-4 text-right font-sans">
                          <button
                            onClick={() => handleExplainFlaggedTx(tx.transaction_id)}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 text-cyan-300 hover:text-white border border-blue-500/40 text-xs font-semibold shadow-[0_0_8px_rgba(6,182,212,0.2)] transition-all cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3 text-purple-400" />
                            <span>Explain Prediction</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-center text-slate-500 text-xs">
                No flagged transactions found in active sample.
              </div>
            )}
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
