import React, { useState, useEffect } from 'react';
import { useApp } from '@/src/AppContext';
import { api } from '@/src/api/client';
import { ModelInfo } from '@/src/types';
import { Badge } from '@/src/components/ui/Base';
import { Upload, FileCode, Download, Cpu } from 'lucide-react';
import { cn } from '@/src/lib/utils';

// ── Download helper ──────────────────────────────────────────────────────────
function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Convert button (reused in both card and dropzone) ────────────────────────
const ConvertButton: React.FC<{ modelId: string; onLog: (t: string, m: string) => void }> = ({ modelId, onLog }) => {
  const [busy, setBusy] = useState(false);

  const handleConvert = async (e: React.MouseEvent) => {
    e.stopPropagation(); // don't trigger card select
    setBusy(true);
    onLog('cmd', `Generating Arduino code for: ${modelId}...`);
    try {
      const res = await api.convertModel(modelId);
      const { header, sketch, header_filename, sketch_filename, arena_kb, size_bytes } = res.data;
      downloadText(header, header_filename);
      // small delay so browser doesn't block two simultaneous downloads
      await new Promise(r => setTimeout(r, 300));
      downloadText(sketch, sketch_filename);
      onLog('out', `Downloaded: ${sketch_filename} + ${header_filename}  (arena=${arena_kb}KB, model=${(size_bytes/1024).toFixed(1)}KB)`);
    } catch (err: any) {
      onLog('err', 'Convert failed: ' + (err.response?.data?.error ?? err.message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={handleConvert}
      disabled={busy}
      title="Generate ready-to-flash Arduino sketch + model_data.h"
      className={cn(
        'flex items-center gap-1.5 px-2 py-1 rounded-sm border text-[10px] font-mono transition-all',
        busy
          ? 'border-border text-text3 cursor-wait'
          : 'border-accent/40 text-accent hover:bg-accent/10 hover:border-accent'
      )}
    >
      {busy ? (
        <span className="animate-pulse">generating...</span>
      ) : (
        <>
          <Download size={10} />
          Arduino Code
        </>
      )}
    </button>
  );
};

// ── Drop zone ────────────────────────────────────────────────────────────────
const DropZone: React.FC = () => {
  const { setIsRunning, setActiveModel, addLog, setActiveSection, setProfileResults } = useApp();
  const [isDragging, setIsDragging]   = useState(false);
  const [uploadedId, setUploadedId]   = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState('');

  const handleIngest = async (file?: File) => {
    setIsRunning('ingesting');
    setProfileResults(null);
    setUploadedId(null);
    addLog('cmd', `Ingesting model: ${file?.name || 'sample'}...`);
    try {
      const formData = new FormData();
      if (file) formData.append('file', file);
      const res = await api.ingestFile(formData);
      setActiveModel(res.data);
      setUploadedId(res.data.id);
      setUploadedName(res.data.name);
      addLog('out', `Model ingested: ${res.data.name}  (arena=${res.data.target_min_ram}KB)`);
      setActiveSection('profiler');
    } catch (err) {
      addLog('err', 'Ingestion failed: ' + (err as Error).message);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleIngest(e.dataTransfer.files[0]); }}
        className={cn(
          'h-40 border-2 border-dashed border-border2 rounded-sm flex flex-col items-center justify-center gap-3 transition-all cursor-pointer group',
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
        <Upload size={28} className={cn('transition-colors', isDragging ? 'text-accent' : 'text-text3 group-hover:text-text2')} />
        <div className="flex flex-col items-center gap-1">
          <span className="text-xs font-mono text-text2 uppercase tracking-wider">Drop .tflite file here</span>
          <span className="text-[9px] text-text3 font-mono uppercase">or click to browse</span>
        </div>
        <div className="flex gap-2">
          {['.tflite', '.h5', '.pb'].map(ext => (
            <span key={ext} className="px-1.5 py-0.5 border border-border2 rounded-[2px] text-[9px] text-text3 font-mono">{ext}</span>
          ))}
        </div>
      </div>

      {/* Show convert option after successful upload */}
      {uploadedId && (
        <div className="flex items-center justify-between bg-surface border border-accent/20 rounded-sm px-3 py-2">
          <div className="flex items-center gap-2">
            <FileCode size={12} className="text-accent" />
            <span className="text-[10px] font-mono text-text">{uploadedName}</span>
            <span className="text-[9px] text-text3 font-mono">loaded</span>
          </div>
          <ConvertButton modelId={uploadedId} onLog={addLog} />
        </div>
      )}
    </div>
  );
};

// ── Sample library ───────────────────────────────────────────────────────────
const SampleLibrary: React.FC = () => {
  const [samples, setSamples]           = useState<ModelInfo[]>([]);
  const [showAll, setShowAll]           = useState(false);
  const [isLoading, setIsLoading]       = useState(true);
  const { setIsRunning, setActiveModel, addLog, setActiveSection, setProfileResults } = useApp();

  useEffect(() => {
    api.getSamples()
      .then(res => setSamples(res.data))
      .catch(err => addLog('err', 'Failed to fetch samples: ' + err.message))
      .finally(() => setIsLoading(false));
  }, []);

  const handleSelect = async (model: ModelInfo) => {
    setIsRunning('ingesting');
    setProfileResults(null);
    addLog('cmd', `Loading sample: ${model.name}...`);
    try {
      const res = await api.ingestSample(model.id);
      setActiveModel(res.data);
      addLog('out', `Loaded: ${model.name}  (arena=${res.data.target_min_ram}KB)`);
      setActiveSection('profiler');
    } catch (err) {
      addLog('err', 'Failed to load sample: ' + (err as Error).message);
    } finally {
      setIsRunning(false);
    }
  };

  const displayed = showAll ? samples : samples.slice(0, 4);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <span className="text-[9px] text-text3 font-mono uppercase tracking-widest font-bold">Sample Library</span>
        <div className="h-[1px] flex-1 bg-border" />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-10">
          <span className="text-[10px] text-text3 font-mono animate-pulse">loading samples...</span>
        </div>
      ) : samples.length === 0 ? (
        <div className="bg-surface/50 border border-border border-dashed p-8 rounded-sm text-center">
          <span className="text-[10px] text-text3 font-mono italic">No samples found</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {displayed.map(sample => (
            <div
              key={sample.id}
              className="bg-surface border border-border rounded-sm hover:border-accent/40 transition-all group"
            >
              {/* Clickable main area — loads the model */}
              <div
                onClick={() => handleSelect(sample)}
                className="p-4 cursor-pointer"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono font-bold text-text group-hover:text-accent transition-colors">
                    {sample.name}
                  </span>
                  <Badge variant={sample.complexity === 'HIGH' ? 'high' : sample.complexity === 'MED' ? 'med' : 'low'}>
                    {sample.complexity}
                  </Badge>
                </div>
                <div className="flex gap-2 mb-2">
                  <span className="text-[10px] text-accent font-mono">
                    {(sample.size_kb || 0).toFixed(1)} KB
                  </span>
                  <span className="text-[9px] text-text3 font-mono">{sample.layers} layers · {sample.params?.toLocaleString()} params</span>
                </div>
                <p className="text-[9px] text-text3 font-mono leading-relaxed">{sample.task}</p>
              </div>

              {/* Action bar */}
              <div className="px-4 pb-3 flex items-center justify-between border-t border-border mt-1 pt-2">
                <button
                  onClick={() => handleSelect(sample)}
                  className="flex items-center gap-1 text-[9px] font-mono text-text3 hover:text-accent transition-colors"
                >
                  <Cpu size={9} />
                  Load & Profile
                </button>
                <ConvertButton modelId={sample.id} onLog={addLog} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!showAll && samples.length > 4 && (
        <button
          onClick={() => setShowAll(true)}
          className="text-[10px] text-text3 font-mono hover:text-accent transition-colors self-start"
        >
          Show all ({samples.length})
        </button>
      )}
    </div>
  );
};

// ── Section root ─────────────────────────────────────────────────────────────
export const IngestSection: React.FC = () => (
  <div className="p-6 flex flex-col gap-8 max-w-4xl mx-auto">
    <header className="flex flex-col gap-1">
      <h1 className="text-sm font-medium text-text">Model Ingest</h1>
      <span className="text-[9px] text-text3 font-mono uppercase tracking-widest">
        Upload a .tflite model or select a sample — then click <span className="text-accent">Arduino Code</span> to download a ready-to-flash sketch
      </span>
    </header>
    <DropZone />
    <SampleLibrary />
  </div>
);
