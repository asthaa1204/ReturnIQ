import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import OverviewPage from './pages/OverviewPage';
import TransactionsPage from './pages/TransactionsPage';
import FraudDetectionPage from './pages/FraudDetectionPage';
import ReturnAnalysisPage from './pages/ReturnAnalysisPage';
import PatternMiningPage from './pages/PatternMiningPage';
import CustomerAnalysisPage from './pages/CustomerAnalysisPage';
import DatasetManagementPage from './pages/DatasetManagementPage';
import ModelComparisonPage from './pages/ModelComparisonPage';
import FraudHeatmapPage from './pages/FraudHeatmapPage';
import WhatIfSimulatorPage from './pages/WhatIfSimulatorPage';
import DataQualityPage from './pages/DataQualityPage';

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState('all');
  const [selectedDataset, setSelectedDataset] = useState('all');
  const [globalSearch, setGlobalSearch] = useState('');

  const handleRefresh = () => {
    setIsRefreshing(true);
    setRefreshKey(prev => prev + 1);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  const renderActivePage = () => {
    const commonProps = {
      key: `${refreshKey}-${dateRange}-${selectedDataset}`,
      setActivePage,
      dateRange,
      selectedDataset,
      globalSearch
    };

    switch (activePage) {
      case 'overview':
        return <OverviewPage {...commonProps} />;
      case 'transactions':
        return <TransactionsPage {...commonProps} />;
      case 'fraud':
        return <FraudDetectionPage {...commonProps} />;
      case 'returns':
        return <ReturnAnalysisPage {...commonProps} />;
      case 'patterns':
        return <PatternMiningPage {...commonProps} />;
      case 'customers':
        return <CustomerAnalysisPage {...commonProps} />;
      case 'model_comparison':
        return <ModelComparisonPage {...commonProps} />;
      case 'heatmap':
        return <FraudHeatmapPage {...commonProps} />;
      case 'whatif':
        return <WhatIfSimulatorPage {...commonProps} />;
      case 'data_quality':
        return <DataQualityPage {...commonProps} />;
      case 'datasets':
        return <DatasetManagementPage {...commonProps} setSelectedDataset={setSelectedDataset} />;
      default:
        return <OverviewPage {...commonProps} />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-ambient-glow font-sans text-slate-100 antialiased selection:bg-blue-600 selection:text-white">
      {/* Dark Glass Sidebar */}
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Navbar 
          activePage={activePage} 
          onRefresh={handleRefresh} 
          isRefreshing={isRefreshing}
          dateRange={dateRange}
          setDateRange={setDateRange}
          selectedDataset={selectedDataset}
          setSelectedDataset={setSelectedDataset}
          globalSearch={globalSearch}
          setGlobalSearch={setGlobalSearch}
          setActivePage={setActivePage}
        />

        <main className="flex-1 overflow-y-auto p-5 md:p-6 lg:p-7">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}
