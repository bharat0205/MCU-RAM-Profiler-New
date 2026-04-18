import React, { useEffect, useState } from 'react';
import { useApp } from '@/src/AppContext';
import { api } from '@/src/api/client';
import { geminiService } from '@/src/services/geminiService';
import { StatCard, Badge } from '@/src/components/ui/Base';
import { Sparkles, BrainCircuit } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export const AnalysisSection: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [insights, setInsights] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { selectedLayer, setSelectedLayer, addLog, profileResults, activeModel } = useApp();

  useEffect(() => {
    api.getAnalysis().then(res => setData(res.data)).catch(err => addLog('err', 'Analysis failed: ' + err.message));
  }, []);

  const handleAIAnalysis = async () => {
    if (!activeModel || !profileResults) {
      addLog('err', 'Model and profile results required for AI analysis');
      return;
    }
    setIsAnalyzing(true);
    addLog('cmd', 'Requesting AI memory trace analysis...');
    try {
      const res = await geminiService.analyzeModel(activeModel, profileResults);
      setInsights(res);
      addLog('out', 'AI Insights generated successfully');
    } catch (err) {
      addLog('err', 'AI Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!data) return <div className="p-6 text-text3 font-mono">Loading analysis...</div>;

  // Use profile results from context if available for consistency
  const minRam = profileResults?.min_kb ?? data.min_ram_kb;
  const optimalRam = profileResults?.optimal_kb ?? data.optimal_kb;
  const estFlash = profileResults?.est_flash_kb ?? data.est_flash_kb;

  return (
    <div className="p-6 flex flex-col gap-8">
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Min RAM Req" value={`${(minRam || 0).toFixed(1)} KB`} sub="Static Alloc 0x20004000" color="green" />
        <StatCard label="Optimal RAM" value={`${(optimalRam || 0).toFixed(1)} KB`} sub="Heap Target 98.2% Efficiency" color="green" />
        <StatCard label="Est. Flash" value={`${((estFlash || 0) / 1024).toFixed(2)} MB`} sub="Binary Size Sector 014" color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-xs font-mono font-bold text-text uppercase tracking-widest">Memory Trace Analysis</h2>
            <span className="text-[9px] text-text3 font-mono uppercase tracking-widest">Per-layer peak buffer utilization</span>
          </div>

          <div className="bg-surface border border-border p-4 rounded-sm flex flex-col gap-4">
            <div className="flex justify-between text-[9px] text-text3 font-mono border-b border-border pb-2">
              <span>0 KB</span>
              <span>{(minRam * 0.5).toFixed(0)} KB</span>
              <span>{minRam.toFixed(0)} KB</span>
              <span>{(minRam * 1.5).toFixed(0)} KB</span>
            </div>

            <div className="flex flex-col gap-2">
              {data.layers.map((layer: any, i: number) => {
                const percentage = (layer.peak_kb / (minRam * 1.5)) * 100;
                const color = percentage > (minRam / (minRam * 1.5) * 100 * 0.9) ? 'bg-danger' : percentage > 40 ? 'bg-amber' : 'bg-blue';
                
                return (
                  <div 
                    key={i} 
                    onClick={() => setSelectedLayer(layer)}
                    className={cn(
                      'flex items-center gap-4 group cursor-pointer p-1 rounded-sm transition-colors',
                      selectedLayer?.name === layer.name ? 'bg-accent-glow' : 'hover:bg-raised'
                    )}
                  >
                    <span className="w-32 shrink-0 text-[10px] font-mono text-text2 group-hover:text-text truncate">{layer.name}</span>
                    <div className="flex-1 h-3 bg-border2 rounded-sm overflow-hidden relative">
                      <div 
                        className={cn('h-full transition-all duration-500', color)} 
                        style={{ width: `${percentage}%` }} 
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right text-[10px] font-mono text-text3">{(layer.peak_kb || 0).toFixed(1)} KB</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <div className="flex flex-col gap-1">
              <h2 className="text-xs font-mono font-bold text-text uppercase tracking-widest flex items-center gap-2">
                <BrainCircuit size={14} className="text-accent" />
                AI Insights
              </h2>
              <span className="text-[9px] text-text3 font-mono uppercase tracking-widest">Heuristic analysis via Gemini 3</span>
            </div>
            <button 
              onClick={handleAIAnalysis}
              disabled={isAnalyzing || !profileResults}
              className="text-[10px] font-mono text-accent hover:text-accent/80 disabled:text-text3 flex items-center gap-2 transition-colors"
            >
              <Sparkles size={12} className={cn(isAnalyzing && "animate-spin")} />
              {isAnalyzing ? "ANALYZING..." : "RUN AI ANALYSIS"}
            </button>
          </div>

          <div className="bg-surface border border-border p-4 rounded-sm flex flex-col gap-3 min-h-[200px]">
            {insights.length > 0 ? (
              insights.map((insight, i) => (
                <div key={i} className="flex gap-3 items-start border-l-2 border-accent/30 pl-3 py-1">
                  <span className="text-[11px] text-text2 font-mono leading-relaxed">{insight}</span>
                </div>
              ))
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 opacity-30">
                <BrainCircuit size={32} />
                <span className="text-[10px] font-mono uppercase">No insights generated yet</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
