import React from 'react';
import { AppProvider, useApp } from './AppContext';
import { TitleBar } from './components/layout/TitleBar';
import { Sidebar } from './components/layout/Sidebar';
import { RightPanel } from './components/layout/RightPanel';
import { StatusBar } from './components/layout/StatusBar';

import { IngestSection } from './sections/Ingest';
import { ConfigSection } from './sections/Config';
import { ProfilerSection } from './sections/Profiler';
import { AnalysisSection } from './sections/Analysis';
import { HardwareSection } from './sections/Hardware';
import { LongRunSection } from './sections/LongRun';
import { ResearchSection } from './sections/Research';
import { ValidationSection } from './sections/Validation';

import { ErrorBoundary } from './components/ErrorBoundary';

const MainContent = () => {
  const { activeSection } = useApp();

  const renderSection = () => {
    switch (activeSection) {
      case 'ingest': return (
        <ErrorBoundary name="Model Ingest">
          <IngestSection />
        </ErrorBoundary>
      );
      case 'config': return (
        <ErrorBoundary name="Configuration">
          <ConfigSection />
        </ErrorBoundary>
      );
      case 'profiler': return (
        <ErrorBoundary name="ProfilerSection">
          <ProfilerSection />
        </ErrorBoundary>
      );
      case 'validation': return (
        <ErrorBoundary name="Hardware Validation">
          <ValidationSection />
        </ErrorBoundary>
      );
      case 'analysis': return (
        <ErrorBoundary name="Telemetry Analysis">
          <AnalysisSection />
        </ErrorBoundary>
      );
      case 'hardware': return (
        <ErrorBoundary name="Board Selection">
          <HardwareSection />
        </ErrorBoundary>
      );
      case 'longrun': return (
        <ErrorBoundary name="Stress Testing">
          <LongRunSection />
        </ErrorBoundary>
      );
      case 'research': return (
        <ErrorBoundary name="Research Sandbox">
          <ResearchSection />
        </ErrorBoundary>
      );
      default: return <IngestSection />;
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-bg">
      {renderSection()}
    </main>
  );
};

export default function App() {
  return (
    <AppProvider>
      <div className="h-screen flex flex-col overflow-hidden bg-bg">
        <TitleBar />
        <div className="flex-1 flex overflow-hidden">
          <Sidebar />
          <MainContent />
          <RightPanel />
        </div>
        <StatusBar />
      </div>
    </AppProvider>
  );
}
