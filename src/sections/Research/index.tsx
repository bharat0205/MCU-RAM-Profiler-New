import React, { useEffect, useState } from 'react';
import { useApp } from '@/src/AppContext';
import { api } from '@/src/api/client';
import { geminiService } from '@/src/services/geminiService';
import { StatCard, Badge, ProgressBar, Button } from '@/src/components/ui/Base';
import { Scatter } from 'react-chartjs-2';
import { Sparkles, BrainCircuit, MessageSquare, Send } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export const ResearchSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState('Pareto Frontier');
  const [paretoData, setParetoData] = useState<any>(null);
  const [anomalyStatus, setAnomalyStatus] = useState<any>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const { addLog, activeModel, profileResults } = useApp();

  useEffect(() => {
    const fetchResearch = async () => {
      const res = await api.getPareto(activeModel?.size_kb, activeModel?.target_min_ram);
      setParetoData(res.data);
    };
    fetchResearch();
  }, [activeModel]);

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isAsking) return;

    const userMsg = chatInput;
    setChatInput('');
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsAsking(true);

    try {
      const res = await geminiService.chat(userMsg, { activeModel, profileResults });
      setChatHistory(prev => [...prev, { role: 'ai', text: res }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'ai', text: "Error communicating with AI." }]);
    } finally {
      setIsAsking(false);
    }
  };

  useEffect(() => {
    const pollAnomaly = setInterval(() => {
      if (activeTab === 'Anomaly Detector') {
        api.getAnomalyStatus().then(res => setAnomalyStatus(res.data));
      }
    }, 3000);
    return () => clearInterval(pollAnomaly);
  }, [activeTab]);

  const chartData = (paretoData && paretoData.models) ? {
    datasets: [
      {
        label: 'Industry Benchmarks',
        data: paretoData.models.filter((m: any) => !m.is_current).map((m: any) => ({ x: m.file_size_kb, y: m.min_ram_kb, label: m.name })),
        backgroundColor: '#3d5268',
        pointRadius: 4,
      },
      {
        label: 'Current Match',
        data: paretoData.models.filter((m: any) => m.is_current).map((m: any) => ({ x: m.file_size_kb, y: m.min_ram_kb, label: m.name })),
        backgroundColor: '#00e5a0',
        pointRadius: 10,
        pointHoverRadius: 12,
        showLine: false,
      }
    ]
  } : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      tooltip: {
        callbacks: {
          label: (ctx: any) => `${ctx.raw.label}: ${ctx.raw.x}KB File, ${ctx.raw.y}KB RAM`
        }
      }
    },
    scales: {
      x: { title: { display: true, text: 'File Size KB', color: '#3d5268' }, grid: { color: '#1e2730' }, ticks: { color: '#3d5268' } },
      y: { title: { display: true, text: 'Min RAM KB', color: '#3d5268' }, grid: { color: '#1e2730' }, ticks: { color: '#3d5268' } },
    }
  };

  return (
    <div className="p-6 flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <h1 className="text-sm font-medium text-text">Research View</h1>
        <div className="flex border-b border-border">
          {['Pareto Frontier', 'Anomaly Detector', 'Gemini Lab'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'px-4 py-2 text-[10px] font-mono uppercase tracking-wider transition-colors flex items-center gap-2',
                activeTab === tab ? 'text-accent border-b border-accent' : 'text-text3 hover:text-text2'
              )}
            >
              {tab === 'Gemini Lab' && <Sparkles size={12} />}
              {tab}
            </button>
          ))}
        </div>
      </header>

      {activeTab === 'Pareto Frontier' && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-text3 font-mono uppercase tracking-widest">Coordinate System: Efficiency Mapping</span>
            <span className="text-[9px] text-text3 font-mono uppercase tracking-widest">Y: Min RAM KB | X: File Size KB</span>
          </div>

          {chartData && (
            <div className="bg-surface border border-border p-6 rounded-sm h-[400px] relative">
              <div className="absolute top-10 left-10 border border-dashed border-accent/30 bg-accent/5 p-2 rounded-sm pointer-events-none">
                <span className="text-[9px] text-accent font-mono uppercase">Efficiency Zone</span>
              </div>
              <Scatter data={chartData} options={chartOptions} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <StatCard label="Inference Latency" value="12.4ms" color="green" />
            <StatCard label="Throughput" value="420 tps" color="blue" />
          </div>
        </div>
      )}

      {activeTab === 'Anomaly Detector' && (
        <div className="flex flex-col gap-6 max-w-2xl">
          <div className="bg-surface border border-border p-6 rounded-sm flex flex-col gap-6">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-text2 font-mono uppercase">Status: {anomalyStatus?.status}</span>
              <span className="text-[10px] text-text3 font-mono uppercase">Analyzing Block #{anomalyStatus?.layer || '0'}</span>
            </div>
            <ProgressBar value={anomalyStatus?.progress || 0} animated label="Deep Scan Progress" />
            {anomalyStatus?.logs && (
              <div className="flex flex-col gap-1 mt-2">
                {anomalyStatus.logs.map((log: string, i: number) => (
                  <span key={i} className="text-[9px] text-text3 font-mono">› {log}</span>
                ))}
              </div>
            )}
          </div>

          {anomalyStatus?.alert && (
            <div className="border-l-2 border-amber bg-amber/5 p-4 rounded-sm flex flex-col gap-3 animate-pulse">
              <h3 className="text-[10px] text-amber font-mono font-bold uppercase">Heuristic Alert</h3>
              <p className="text-[11px] text-text2 font-mono leading-relaxed">
                {anomalyStatus.alert_message}
              </p>
            </div>
          )}

          <div className="flex justify-between items-center bg-surface border border-border p-4 rounded-sm">
            <span className="text-[10px] text-text3 font-mono uppercase tracking-widest">Current State</span>
            <Badge variant="active">TRAINING</Badge>
          </div>
        </div>
      )}

      {activeTab === 'Gemini Lab' && (
        <div className="flex flex-col gap-6 max-w-3xl">
          <div className="bg-surface border border-border rounded-sm flex flex-col h-[500px]">
            <div className="p-4 border-b border-border flex items-center gap-2">
              <BrainCircuit size={16} className="text-accent" />
              <span className="text-[10px] font-mono font-bold uppercase text-text">AI Research Assistant</span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
              {chatHistory.length === 0 && (
                <div className="flex-1 flex flex-col items-center justify-center gap-4 opacity-30">
                  <MessageSquare size={48} />
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-mono uppercase">Ask about your model</span>
                    <span className="text-[9px] font-mono text-center max-w-[200px]">
                      "How can I reduce the RAM usage of my Conv2D layers?"
                    </span>
                  </div>
                </div>
              )}
              {chatHistory.map((msg, i) => (
                <div key={i} className={cn(
                  "flex flex-col gap-1 max-w-[80%]",
                  msg.role === 'user' ? "self-end items-end" : "self-start items-start"
                )}>
                  <span className="text-[9px] text-text3 font-mono uppercase">{msg.role === 'user' ? 'ENGINEER' : 'GEMINI_AI'}</span>
                  <div className={cn(
                    "p-3 rounded-sm text-[11px] font-mono leading-relaxed",
                    msg.role === 'user' ? "bg-accent text-[#050f09]" : "bg-raised border border-border text-text2"
                  )}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isAsking && (
                <div className="self-start flex flex-col gap-1">
                  <span className="text-[9px] text-text3 font-mono uppercase">GEMINI_AI</span>
                  <div className="p-3 bg-raised border border-border rounded-sm">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleChat} className="p-4 border-t border-border flex gap-2">
              <input 
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Ask a technical question..."
                className="flex-1 bg-raised border border-border2 rounded-sm px-3 py-2 text-[11px] font-mono text-text outline-none focus:border-accent transition-colors"
              />
              <button 
                type="submit"
                disabled={!chatInput.trim() || isAsking}
                className="bg-accent text-[#050f09] p-2 rounded-sm hover:bg-accent/90 disabled:opacity-50 transition-colors"
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
