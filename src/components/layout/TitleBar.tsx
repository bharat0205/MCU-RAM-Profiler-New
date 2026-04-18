import React from 'react';
import { useApp } from '@/src/AppContext';
import { Button } from '@/src/components/ui/Base';
import { api } from '@/src/api/client';
import { Play } from 'lucide-react';

export const TitleBar: React.FC = () => {
  const { setIsRunning, addLog, setActiveSection } = useApp();

  const handleProfileAll = async () => {
    setIsRunning('batch');
    addLog('cmd', 'Initiating batch profiling for all sample models...');
    try {
      const res = await api.profileAll();
      addLog('out', `Batch complete: ${res.data.summary.passed}/${res.data.summary.total} models passed.`);
      addLog('out', `Avg Latency: ${res.data.summary.avg_latency} | Total VRAM: ${res.data.summary.total_vram}`);
      setActiveSection('research');
    } catch (err) {
      addLog('err', 'Batch profiling failed: ' + (err as Error).message);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <header className="h-8 bg-surface border-b border-border flex items-center px-3 justify-between shrink-0">
      <div className="flex items-center gap-6">
        <span className="text-accent font-mono font-bold text-[11px] tracking-tight">MemOS Studio</span>
        <nav className="flex gap-4">
          {['File', 'Edit', 'View', 'Terminal', 'Help'].map(item => (
            <button key={item} className="text-text3 font-mono text-[10px] hover:text-text transition-colors">
              {item}
            </button>
          ))}
        </nav>
      </div>
      
      <div className="text-text3 font-mono text-[10px] tracking-wider">
        PROJECT_ALPHA <span className="opacity-50">v1.0.4-stable</span>
      </div>
      
      <div className="flex items-center gap-3">
        <input 
          type="text" 
          placeholder="SEARCH_ASSETS" 
          className="bg-raised border border-border rounded-sm px-2 py-0.5 font-mono text-[10px] text-text outline-none focus:border-accent w-40"
        />
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleProfileAll}
          className="border-accent/30 text-accent hover:bg-accent/10 flex gap-1.5 items-center"
        >
          <Play size={10} fill="currentColor" />
          Profile All Samples
        </Button>
      </div>
    </header>
  );
};
