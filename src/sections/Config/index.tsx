import React from 'react';
import { useApp } from '@/src/AppContext';
import { RangeSlider, FormInput, Toggle } from '@/src/components/ui/Form';
import { Button } from '@/src/components/ui/Base';

export const ConfigSection: React.FC = () => {
  const { config, setConfig, addLog } = useApp();

  const handleReset = () => {
    setConfig({
      threshold: 82.4,
      iterations: 1024,
      arenaSizes: '8,16,32,64',
      autotune: false,
    });
    addLog('cmd', 'Configuration reset to defaults');
  };

  const handleCommit = () => {
    addLog('out', 'Configuration changes committed');
  };

  return (
    <div className="p-6 flex flex-col gap-8 max-w-2xl mx-auto">
      <header className="flex justify-between items-center">
        <h1 className="text-sm font-mono uppercase tracking-widest text-text3">ENGINE_CONFIGURATION</h1>
        <span className="text-[9px] text-text3 font-mono uppercase tracking-widest">NODE_UID: 0xFD29 MEMOS ALPHA</span>
      </header>

      <div className="bg-surface border border-border p-6 rounded-sm flex flex-col gap-8">
        <RangeSlider
          label="Improvement Threshold"
          min={0}
          max={100}
          step={0.1}
          value={config.threshold}
          onChange={(val) => setConfig(prev => ({ ...prev, threshold: val }))}
          unit="%"
        />

        <FormInput
          label="Iterations per cycle"
          type="number"
          value={config.iterations}
          onChange={(val) => setConfig(prev => ({ ...prev, iterations: parseInt(val) || 0 }))}
        />

        <FormInput
          label="Arena Sizes"
          value={config.arenaSizes}
          onChange={(val) => setConfig(prev => ({ ...prev, arenaSizes: val }))}
          helper="Comma separated integers"
        />

        <Toggle
          label="Automatic Optimization (Auto-tune)"
          checked={config.autotune}
          onChange={(val) => setConfig(prev => ({ ...prev, autotune: val }))}
        />

        <div className="flex gap-4 pt-4 border-t border-border">
          <Button variant="outline" onClick={handleReset} className="flex-1">Reset to Default</Button>
          <Button variant="primary" onClick={handleCommit} className="flex-1">Commit Changes</Button>
        </div>
      </div>
    </div>
  );
};
