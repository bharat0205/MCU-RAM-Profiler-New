import React, { useState, useEffect } from 'react';
import { useApp } from '@/src/AppContext';
import { api } from '@/src/api/client';
import { ModelInfo } from '@/src/types';
import { Badge } from '@/src/components/ui/Base';
import { Upload, FileCode } from 'lucide-react';
import { cn } from '@/src/lib/utils';

const DropZone: React.FC = () => {
  const { setIsRunning, setActiveModel, addLog, setActiveSection, setProfileResults } = useApp();
  const [isDragging, setIsDragging] = useState(false);

  const handleIngest = async (file?: File) => {
    setIsRunning('ingesting');
    setProfileResults(null);
    addLog('cmd', `Ingesting model: ${file?.name || 'sample'}...`);
    
    try {
      const formData = new FormData();
      if (file) formData.append('file', file);
      
      const res = await api.ingestFile(formData);
      setActiveModel(res.data);
      addLog('out', `Model ingested successfully: ${res.data.name}`);
      setActiveSection('profiler');
    } catch (err) {
      addLog('err', 'Ingestion failed: ' + (err as Error).message);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div 
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleIngest(e.dataTransfer.files[0]); }}
      className={cn(
        'h-48 border-2 border-dashed border-border2 rounded-sm flex flex-col items-center justify-center gap-4 transition-all cursor-pointer group',
        isDragging ? 'border-accent bg-accent-glow' : 'hover:border-text3 hover:bg-raised'
      )}
      onClick={() => document.getElementById('file-input')?.click()}
    >
      <input 
        id="file-input" 
        type="file" 
        className="hidden" 
        onChange={(e) => e.target.files?.[0] && handleIngest(e.target.files[0])} 
      />
      <Upload size={32} className={cn('transition-colors', isDragging ? 'text-accent' : 'text-text3 group-hover:text-text2')} />
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-mono text-text2 uppercase tracking-wider">Drop neural weights here</span>
        <span className="text-[9px] text-text3 font-mono uppercase">OR CLICK TO BROWSE LOCAL FILESYSTEM</span>
      </div>
      <div className="flex gap-2">
        {['.tflite', '.h5', '.pb', '.zip'].map(ext => (
          <span key={ext} className="px-1.5 py-0.5 border border-border2 rounded-[2px] text-[9px] text-text3 font-mono">{ext}</span>
        ))}
      </div>
    </div>
  );
};

const SampleLibrary: React.FC = () => {
  const [samples, setSamples] = useState<ModelInfo[]>([]);
  const { setIsRunning, setActiveModel, addLog, setActiveSection, setProfileResults } = useApp();

  const [showAllSamples, setShowAllSamples] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    api.getSamples()
      .then(res => setSamples(res.data))
      .catch(err => {
        console.error('Samples failed:', err);
        addLog('err', 'Failed to fetch sample library: ' + err.message);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleSelect = async (model: ModelInfo) => {
    setIsRunning('ingesting');
    setProfileResults(null);
    addLog('cmd', `Loading sample model: ${model.name}...`);
    try {
      const res = await api.ingestSample(model.id);
      setActiveModel(res.data);
      addLog('out', `Sample model loaded: ${model.name}`);
      setActiveSection('profiler');
    } catch (err) {
      addLog('err', 'Failed to load sample: ' + (err as Error).message);
    } finally {
      setIsRunning(false);
    }
  };

  const displayedSamples = showAllSamples ? samples : samples.slice(0, 2);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <span className="text-[9px] text-text3 font-mono uppercase tracking-widest font-bold">Sample Library</span>
        <div className="h-[1px] flex-1 bg-border" />
      </div>
      
      {isLoading ? (
        <div className="flex items-center justify-center py-10">
          <span className="text-[10px] text-text3 font-mono animate-pulse">REQUISITIONING ASSETS FROM BUFFER...</span>
        </div>
      ) : samples.length === 0 ? (
        <div className="bg-surface/50 border border-border border-dashed p-8 rounded-sm text-center">
          <span className="text-[10px] text-text3 font-mono uppercase italic">No sample assets discovered in primary memory bank</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedSamples.map(sample => (
            <div 
              key={sample.id}
              onClick={() => handleSelect(sample)}
              className="bg-surface border border-border p-4 rounded-sm hover:border-accent/50 transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-3">
                <span className="text-xs font-mono font-bold text-text group-hover:text-accent transition-colors">{sample.name}</span>
                <Badge variant={sample.complexity === 'HIGH' ? 'high' : sample.complexity === 'MED' ? 'med' : 'low'}>
                  {sample.complexity}
                </Badge>
              </div>
              <div className="flex gap-3 mb-2">
                <Badge variant="active" className="bg-transparent border-border2 text-text3">{sample.type || 'TFLITE'}</Badge>
                <span className="text-[10px] text-accent font-mono">
                  {(sample.size_kb || 0) < 1024 
                    ? `${(sample.size_kb || 0).toFixed(1)} KB` 
                    : `${((sample.size_kb || 0) / 1024).toFixed(1)} MB`}
                </span>
              </div>
              <p className="text-[9px] text-text3 font-mono leading-relaxed">{sample.task}</p>
            </div>
          ))}
        </div>
      )}
      
      {!showAllSamples && samples.length > 2 && (
        <button 
          onClick={() => setShowAllSamples(true)}
          className="text-[10px] text-text3 font-mono hover:text-accent transition-colors self-start"
        >
          View all assets ({samples.length})
        </button>
      )}
    </div>
  );
};

export const IngestSection: React.FC = () => {
  return (
    <div className="p-6 flex flex-col gap-8 max-w-4xl mx-auto">
      <header className="flex flex-col gap-1">
        <h1 className="text-sm font-medium text-text">Model Ingest</h1>
        <span className="text-[9px] text-text3 font-mono uppercase tracking-widest">PRIMARY_BUFFER_ACTIVE // PORT_8080</span>
      </header>

      <DropZone />
      <SampleLibrary />
    </div>
  );
};
