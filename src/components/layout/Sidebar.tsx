import React from 'react';
import { useApp } from '@/src/AppContext';
import { cn } from '@/src/lib/utils';
import { 
  Upload, 
  SlidersHorizontal, 
  Play, 
  Layers, 
  Cpu, 
  Clock, 
  ScatterChart,
  CheckCircle2
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'ingest', icon: Upload, label: 'Model Ingest' },
  { id: 'config', icon: SlidersHorizontal, label: 'Engine Config' },
  { id: 'profiler', icon: Play, label: 'Memory Profiler' },
  { id: 'validation', icon: CheckCircle2, label: 'Validation' },
  { id: 'analysis', icon: Layers, label: 'Deep Analysis' },
  { id: 'hardware', icon: Cpu, label: 'Hardware' },
  { id: 'longrun', icon: Clock, label: 'Simulation' },
  { id: 'research', icon: ScatterChart, label: 'Research' },
];

export const Sidebar: React.FC = () => {
  const { activeSection, setActiveSection } = useApp();

  return (
    <aside className="w-[52px] bg-surface border-r border-border flex flex-col items-center py-2 shrink-0">
      {NAV_ITEMS.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => setActiveSection(id)}
          title={label}
          className={cn(
            'w-10 h-10 flex items-center justify-center transition-all relative group',
            activeSection === id ? 'text-accent bg-accent-glow' : 'text-text3 hover:text-text2 hover:bg-raised'
          )}
        >
          {activeSection === id && <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-accent" />}
          <Icon size={16} />
        </button>
      ))}
    </aside>
  );
};
