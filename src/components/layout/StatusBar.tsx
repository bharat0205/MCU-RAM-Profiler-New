import React from 'react';
import { useApp } from '@/src/AppContext';

export const StatusBar: React.FC = () => {
  return (
    <footer className="h-[22px] bg-surface border-t border-border flex items-center px-3 justify-between shrink-0">
      <div className="flex items-center gap-4 text-[9px] font-mono text-text3 uppercase tracking-wider">
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-accent" />
          <span>ENGINE: NOMINAL</span>
        </div>
        <span>MODEL: MEMOS-LLM-v4-BETA</span>
        <span>LOGS: 0 ERRORS</span>
      </div>
      
      <div className="flex items-center gap-4 text-[9px] font-mono text-text3 uppercase tracking-wider">
        <span>SYS_LOAD</span>
        <span>NETWORK</span>
        <span>UTF8</span>
        <span>LN 42, COL 12</span>
        <span className="text-accent">0.02ms</span>
      </div>
    </footer>
  );
};
