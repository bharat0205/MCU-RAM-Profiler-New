import React from 'react';
import { useApp } from '@/src/AppContext';
import { api } from '@/src/api/client';
import { Button, Badge, StatCard } from '@/src/components/ui/Base';
import { CodeBlock } from '@/src/components/ui/Display';
import { Line } from 'react-chartjs-2';
import { cn } from '@/src/lib/utils';

export const ProfilerSection: React.FC = () => {
  const { activeModel, config, profileResults, setProfileResults, setIsRunning, isRunning, addLog } = useApp();

  const handleRun = async () => {
    if (!activeModel) {
      addLog('err', 'No model loaded. Please ingest a model first.');
      return;
    }

    setIsRunning('profiling');
    addLog('cmd', 'Starting memory profiling sweep...');
    
    try {
      const arenaSizes = config.arenaSizes.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
      const res = await api.runProfile({
        arena_sizes: arenaSizes,
        iterations: config.iterations,
        threshold: config.threshold,
        autotune: config.autotune,
        model_name: activeModel.name
      });
      setProfileResults(res.data);
      addLog('out', `Profiling complete. Optimal arena: ${res.data.optimal_kb}KB`);
    } catch (err) {
      addLog('err', 'Profiling failed: ' + (err as Error).message);
    } finally {
      setIsRunning(false);
    }
  };

  const chartData = (profileResults && profileResults.results) ? {
    labels: profileResults.results.map(r => `${r.arena_kb}KB`),
    datasets: [{
      label: 'Time (ms)',
      data: profileResults.results.map(r => r.time_ms),
      borderColor: '#3b8fd4',
      backgroundColor: '#3b8fd4',
      tension: 0.3,
      pointRadius: profileResults.results.map(r => r.status === 'OPTIMAL' ? 8 : 4),
      pointBackgroundColor: profileResults.results.map(r => 
        r.status === 'OPTIMAL' ? '#00e5a0' : 
        r.status === 'FAIL' ? '#3d5268' : '#3b8fd4'
      ),
    }]
  } : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: '#1e2730' }, ticks: { color: '#3d5268', font: { family: 'JetBrains Mono' } } },
      y: { grid: { color: '#1e2730' }, ticks: { color: '#3d5268', font: { family: 'JetBrains Mono' } } },
    }
  };

  return (
    <div className="p-6 flex flex-col gap-6">
      <header className="flex justify-between items-center">
        <div className="flex flex-col gap-1">
          <h1 className="text-sm font-medium text-text">Memory Profiler</h1>
          <span className="text-[9px] text-text3 font-mono uppercase tracking-widest">Real time allocation tracking and performance telemetry.</span>
        </div>
        <Button onClick={handleRun} disabled={isRunning === 'profiling'}>
          {isRunning === 'profiling' ? 'Running...' : 'Run Profiler'}
        </Button>
      </header>

      {profileResults && (
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Min RAM (Req)" value={`${profileResults.min_kb} KB`} sub="Absolute threshold" color="green" />
          <StatCard label="Optimal RAM" value={`${profileResults.optimal_kb} KB`} sub="Suggested headroom" color="green" />
          <StatCard label="Configured Arenas" value={profileResults.results.length.toString()} sub="Samples collected" color="blue" />
        </div>
      )}

      {chartData && (
        <div className="bg-surface border border-border p-4 rounded-sm h-[260px]">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] text-text3 font-mono uppercase tracking-widest">Latent Space Efficiency / ms</span>
            <div className="flex gap-4">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-accent" /><span className="text-[9px] text-text3 font-mono">Current</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-blue" /><span className="text-[9px] text-text3 font-mono">Peak</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-accent" /><span className="text-[9px] text-text3 font-mono">Optimal</span></div>
            </div>
          </div>
          <div className="h-[200px]">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
      )}

      <div className="bg-surface border border-border rounded-sm overflow-hidden">
        <table className="w-full text-left font-mono text-[11px]">
          <thead>
            <tr className="border-b border-border text-text3 uppercase text-[9px] tracking-wider">
              <th className="px-4 py-2 font-medium">Arena (KB)</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Time (ms)</th>
              <th className="px-4 py-2 font-medium">Std Dev</th>
            </tr>
          </thead>
          <tbody>
            {profileResults?.results?.map((row: any, i: number) => (
              <tr 
                key={i} 
                className={cn(
                  'border-b border-border/50 transition-colors',
                  row.status === 'FAIL' ? 'text-danger bg-danger/5 border-l-2 border-l-danger' : 
                  row.status === 'OPTIMAL' ? 'text-accent bg-accent-glow border-l-2 border-l-accent' : 
                  row.is_min ? 'text-blue bg-blue/5 border-l-2 border-l-blue' :
                  'text-text2 hover:bg-raised'
                )}
              >
                <td className="px-4 py-2 flex items-center gap-2">
                  {typeof row.arena_kb === 'number' ? row.arena_kb.toFixed(2) : row.arena_kb || '--'}
                  {row.is_min && <span className="text-[8px] px-1 bg-blue/20 rounded-full text-blue uppercase font-bold">Min</span>}
                </td>
                <td className="px-4 py-2">
                  <Badge variant={row.status === 'FAIL' ? 'fail' : row.status === 'OPTIMAL' ? 'optimal' : 'pass'}>
                    {row.status}
                  </Badge>
                </td>
                <td className="px-4 py-2">{row.time_ms?.toFixed(2) || '--'}</td>
                <td className="px-4 py-2">{row.std_dev?.toFixed(2) || '--'}</td>
              </tr>
            ))}
            {!profileResults && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-text3 italic">Run profiler to see results</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2">
        <button className="text-[10px] text-text3 font-mono hover:text-text transition-colors flex items-center gap-2">
          reproduce_schema.json
        </button>
      </div>
    </div>
  );
};
