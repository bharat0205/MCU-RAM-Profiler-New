import React, { createContext, useContext, useState, ReactNode } from 'react';
import { ModelInfo, ProfileResponse, LayerInfo, LogEntry } from './types';

interface AppContextType {
  activeSection: string;
  setActiveSection: (section: string) => void;
  activeModel: ModelInfo | null;
  setActiveModel: (model: ModelInfo | null) => void;
  profileResults: ProfileResponse | null;
  setProfileResults: (results: ProfileResponse | null) => void;
  config: {
    threshold: number;
    iterations: number;
    arenaSizes: string;
    autotune: boolean;
  };
  setConfig: React.Dispatch<React.SetStateAction<{
    threshold: number;
    iterations: number;
    arenaSizes: string;
    autotune: boolean;
  }>>;
  selectedBoard: any | null;
  setSelectedBoard: (board: any | null) => void;
  matchedBoard: any | null;
  setMatchedBoard: (board: any | null) => void;
  validationResult: any | null;
  setValidationResult: (result: any | null) => void;
  selectedLayer: LayerInfo | null;
  setSelectedLayer: (layer: LayerInfo | null) => void;
  isRunning: false | 'profiling' | 'simulating' | 'ingesting' | 'validating' | 'batch';
  setIsRunning: (status: false | 'profiling' | 'simulating' | 'ingesting' | 'validating' | 'batch') => void;
  logs: LogEntry[];
  addLog: (type: 'cmd' | 'out' | 'err', text: string) => void;
  clearLogs: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeSection, setActiveSection] = useState('ingest');
  const [activeModel, setActiveModel] = useState<ModelInfo | null>(null);
  const [profileResults, setProfileResults] = useState<ProfileResponse | null>(null);
  const [config, setConfig] = useState({
    threshold: 82.4,
    iterations: 1024,
    arenaSizes: '8,16,32,64,128,256',
    autotune: false,
  });
  const [selectedBoard, setSelectedBoard] = useState<any | null>(null);
  const [matchedBoard, setMatchedBoard] = useState<any | null>(null);
  const [validationResult, setValidationResult] = useState<any | null>(null);
  const [selectedLayer, setSelectedLayer] = useState<LayerInfo | null>(null);
  const [isRunning, setIsRunning] = useState<false | 'profiling' | 'simulating' | 'ingesting' | 'validating' | 'batch'>(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = (type: 'cmd' | 'out' | 'err', text: string) => {
    setLogs(prev => [...prev, { type, text, timestamp: new Date().toLocaleTimeString() }]);
  };

  const clearLogs = () => setLogs([]);

  return (
    <AppContext.Provider value={{
      activeSection, setActiveSection,
      activeModel, setActiveModel,
      profileResults, setProfileResults,
      config, setConfig,
      selectedBoard, setSelectedBoard,
      matchedBoard, setMatchedBoard,
      validationResult, setValidationResult,
      selectedLayer, setSelectedLayer,
      isRunning, setIsRunning,
      logs, addLog, clearLogs
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
