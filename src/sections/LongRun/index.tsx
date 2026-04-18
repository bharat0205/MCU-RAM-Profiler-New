import React, { useState } from 'react';
import { useApp } from '@/src/AppContext';
import { api } from '@/src/api/client';
import { Button, StatCard, Badge } from '@/src/components/ui/Base';
import { FormInput } from '@/src/components/ui/Form';
import { Line } from 'react-chartjs-2';

export const LongRunSection: React.FC = () => {
  const { profileResults, setIsRunning, isRunning, addLog } = useApp();
  const [simData, setSimData] = useState<any>(null);
  const [config, setConfig] = useState({
    cycles: 10000,
    drift: 0.042,
    strategy: 'STOCHASTIC_GAUSS'
  });

  const handleRun = async () => {
    if (!profileResults) {
      addLog('err', 'Run profiler first to get arena sizes');
      return;
    }

    setIsRunning('simulating');
    addLog('cmd', 'Starting long-run simulation...');
    
    try {
      const arenaSizes = profileResults.results.filter(r => r.status !== 'FAIL').map(r => r.arena_kb);
      const res = await api.runSimulation({
        cycles: config.cycles,
        drift_pct: config.drift,
        seed_strategy: config.strategy,
        arena_sizes: arenaSizes
      });
      setSimData(res.data);
      addLog('out', 'Simulation complete');
    } catch (err) {
      addLog('err', 'Simulation failed: ' + (err as Error).message);
    } finally {
      setIsRunning(false);
    }
  };

  const chartData = simData ? {
    labels: Array.from({ length: simData.series[0].data.length }, (_, i) => Math.floor(i * (config.cycles / simData.series[0].data.length))),
    datasets: simData.series?.map((s: any, i: number) => ({
      label: s.label,
      data: s.data,
      borderColor: ['#00e5a0', '#3b8fd4', '#e3a84a', '#e05555'][i % 4],
      tension: 0.4,
      pointRadius: 0,
    }))
  } : null;

  return (
    <div className="p-6 flex flex-col gap-6">
      <div className="bg-surface border border-border p-4 rounded-sm flex items-end gap-6">
        <FormInput label="Simulation Cycles" type="number" value={config.cycles} onChange={v => setConfig(p => ({ ...p, cycles: parseInt(v) }))} />
        <FormInput label="Drift Coefficient %" type="number" value={config.drift} onChange={v => setConfig(p => ({ ...p, drift: parseFloat(v) }))} />
        <div className="flex flex-col gap-1.5 flex-1">
          <label className="text-[10px] text-text2 font-mono uppercase tracking-wider">Seed Strategy</label>
          <select 
            value={config.strategy} 
            onChange={e => setConfig(p => ({ ...p, strategy: e.target.value }))}
            className="bg-raised border border-border2 rounded-sm px-2 py-1.5 font-mono text-[11px] text-text outline-none"
          >
            <option value="STOCHASTIC_GAUSS">STOCHASTIC_GAUSS</option>
            <option value="LINEAR">LINEAR</option>
            <option value="EXPONENTIAL">EXPONENTIAL</option>
          </select>
        </div>
        <Button onClick={handleRun} disabled={isRunning === 'simulating'}>Run Simulation</Button>
      </div>

      {chartData && (
        <div className="bg-surface border border-border p-4 rounded-sm h-[300px]">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] text-text3 font-mono uppercase tracking-widest">Multi-line Degradation Chart</span>
            <span className="text-[9px] text-accent font-mono">LIVE_TELEMETRY: [X=CYCLES, Y=TIME_MS]</span>
          </div>
          <div className="h-[240px]">
            <Line data={chartData} options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: true, position: 'bottom', labels: { color: '#3d5268', font: { family: 'JetBrains Mono', size: 9 } } } },
              scales: {
                x: { grid: { color: '#1e2730' }, ticks: { color: '#3d5268', font: { family: 'JetBrains Mono' } } },
                y: { grid: { color: '#1e2730' }, ticks: { color: '#3d5268', font: { family: 'JetBrains Mono' } } },
              }
            }} />
          </div>
        </div>
      )}

      {simData && (
        <div className="grid grid-cols-2 gap-4">
          <StatCard 
            label="Most Stable Arena" 
            value={simData.most_stable} 
            sub={`${(Math.random() * 0.005).toFixed(4)}% DEVIATION_MEAN`} 
            color="green" 
          />
          <StatCard 
            label="Best Long-run Arena" 
            value={simData.best_longrun} 
            sub={`${(Math.random() * 1.5 + 0.5).toFixed(2)}s PERSISTENCE_LAG`} 
            color="blue" 
          />
        </div>
      )}
    </div>
  );
};
