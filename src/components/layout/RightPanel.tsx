import React, { useState } from 'react';
import { useApp } from '@/src/AppContext';
import { cn } from '@/src/lib/utils';
import { Terminal, CodeBlock } from '@/src/components/ui/Display';
import { ProgressBar, Badge } from '@/src/components/ui/Base';

export const RightPanel: React.FC = () => {
  const { activeSection, activeModel, logs, isRunning } = useApp();
  const [activeTab, setActiveTab] = useState('Status');

  const tabs = ['Status', 'Metadata', 'Logs'];
  if (activeSection === 'profiler' || activeSection === 'hardware' || activeSection === 'research') {
    tabs.splice(2, 0, 'Model Info');
  }

  return (
    <aside className="w-[272px] bg-panel border-l border-border flex flex-col shrink-0">
      <header className="p-3 border-b border-border flex flex-col gap-0.5">
        <span className="text-[9px] text-text3 font-mono uppercase tracking-widest">CONTEXT_PANEL</span>
        <span className="text-[9px] text-text3 font-mono uppercase tracking-widest font-bold">METADATA_EXTRACTOR</span>
      </header>

      <div className="flex border-b border-border">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'flex-1 py-2 text-[10px] font-mono uppercase tracking-wider transition-colors',
              activeTab === tab ? 'text-text border-b border-accent' : 'text-text3 hover:text-text2'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-6">
        {activeTab === 'Status' && (
          <div className="flex flex-col gap-6">
            {activeSection === 'ingest' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] text-text font-mono font-bold">Ingest Protocol</span>
                  {[
                    '01 Ensure model is in a supported format (.tflite, .h5). Quantized models are preferred.',
                    '02 Drag and drop the weight file into the central console buffer.',
                    '03 System will automatically parse layers and estimate VRAM consumption.'
                  ].map((step, i) => (
                    <div key={i} className="text-[10px] text-text3 font-mono leading-relaxed">
                      {step}
                    </div>
                  ))}
                </div>
                
                <div className="border-l-2 border-amber bg-amber/5 p-2 flex flex-col gap-1">
                  <span className="text-[10px] text-amber font-mono font-bold">System Note</span>
                  <p className="text-[9px] text-text3 font-mono leading-relaxed">
                    Ingest operations may consume up to 4GB of host memory during the validation phase. Ensure adequate overhead.
                  </p>
                </div>

                <ProgressBar value={12} label="HOST_CPU_LOAD" />
                
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-text3 font-mono uppercase">IO_BUFFER</span>
                  <Badge variant="pass">READY</Badge>
                </div>
              </div>
            )}

            {isRunning && (
              <div className="flex flex-col gap-3">
                <span className="text-[10px] text-accent font-mono animate-pulse">
                  {isRunning === 'profiling' ? 'Testing arena: 32KB...' : 
                   isRunning === 'ingesting' ? 'Parsing layers...' : 'Simulating drift...'}
                </span>
                <ProgressBar value={45} animated />
              </div>
            )}

            {!activeModel && activeSection !== 'ingest' && (
              <div className="flex flex-col items-center justify-center gap-2 py-10 opacity-30">
                <span className="text-[11px] font-mono">Load a model first</span>
              </div>
            )}

            {activeModel && (
              <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-text3 font-mono uppercase">Model Status</span>
                  <Badge variant="active">ACTIVE</Badge>
                </div>
                <CodeBlock data={{
                  engine: "memos_v1.0.4",
                  threads: 16,
                  allocator: { type: "static_arena", flags: ["O3", "SIMD_AVX2"] },
                  checksum: "0x8F4A...D92E"
                }} />
              </div>
            )}
          </div>
        )}

        {activeTab === 'Metadata' && (
          <div className="flex flex-col gap-4">
            {activeModel ? (
              <CodeBlock data={activeModel} />
            ) : (
              <span className="text-[10px] text-text3 font-mono italic">No metadata available</span>
            )}
          </div>
        )}

        {activeTab === 'Logs' && (
          <div className="h-[400px]">
            <Terminal lines={logs} />
          </div>
        )}
      </div>

      <footer className="p-3 border-t border-border flex flex-col gap-1">
        <div className="flex justify-between text-[9px] text-text3 font-mono uppercase">
          <span>INGEST_STREAMS</span>
          <span className="text-danger">OFFLINE</span>
        </div>
        <div className="flex justify-between text-[9px] text-text3 font-mono uppercase">
          <span>PARSER_VERSION</span>
          <span>3.4.1</span>
        </div>
      </footer>
    </aside>
  );
};
