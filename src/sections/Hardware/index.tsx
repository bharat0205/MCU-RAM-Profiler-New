import React, { useEffect, useState } from 'react';
import { useApp } from '@/src/AppContext';
import { api } from '@/src/api/client';
import { Badge, Button } from '@/src/components/ui/Base';
import { cn } from '@/src/lib/utils';

export const HardwareSection: React.FC = () => {
  const [boards, setBoards] = useState<any[]>([]);
  const [activeTier, setActiveTier] = useState('LOW-END');
  const { addLog, activeModel, matchedBoard, setMatchedBoard, setSelectedBoard } = useApp();

  useEffect(() => {
    const minRam = activeModel?.target_min_ram || activeModel?.ram_kb || 32;
    const minFlash = activeModel?.size_kb || 256;
    
    api.getHardware(minRam, minFlash)
      .then(res => {
        setBoards(res.data);
        if (activeModel?.complexity === 'HIGH') setActiveTier('HIGH-END');
        else if (activeModel?.complexity === 'MED') setActiveTier('MID-RANGE');
        else if (activeModel?.complexity === 'LOW') setActiveTier('LOW-END');
      })
      .catch(err => addLog('err', 'Hardware scan failed: ' + err.message));
  }, [activeModel]);

  const handleInitialize = async (board: any) => {
    addLog('cmd', `Initializing hardware match with ${board.name}...`);
    try {
      const res = await api.initializeHardware(board.name);
      if (res.data.logs) {
        res.data.logs.forEach((log: string) => addLog('out', log));
      }
      const boardWithMetrics = { ...board, metrics: res.data.real_metrics };
      setMatchedBoard(boardWithMetrics);
      setSelectedBoard(boardWithMetrics);
      addLog('out', `Board ${board.name} matched to profile.`);
    } catch (err) {
      addLog('err', 'Hardware initialization failed: ' + (err as Error).message);
    }
  };

  const tiers = ['ULTRA LOW-END', 'LOW-END', 'MID-RANGE', 'HIGH-END'];
  const filteredBoards = boards.filter(b => b.tier === activeTier);

  return (
    <div className="p-6 flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-text3 font-mono uppercase tracking-widest">
            {activeModel ? `Target Model: ${activeModel.name} (Requires SRAM > ${activeModel.target_min_ram?.toFixed(2)}KB, Flash > ${activeModel.size_kb}KB)` : 'No model selected'}
          </span>
          {matchedBoard && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-text3 font-mono uppercase">Current Match:</span>
              <Badge variant="active">{matchedBoard.name}</Badge>
            </div>
          )}
        </div>
        
        <div className="flex border-b border-border">
          {tiers.map(tier => (
            <button
              key={tier}
              onClick={() => setActiveTier(tier)}
              className={cn(
                'px-4 py-2 text-[10px] font-mono uppercase tracking-wider transition-colors',
                activeTier === tier ? 'text-accent border-b border-accent' : 'text-text3 hover:text-text2'
              )}
            >
              {tier}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredBoards.map((board, i) => (
          <div 
            key={i} 
            className={cn(
              'bg-surface border border-border p-4 rounded-sm flex flex-col gap-4 transition-all',
              !board.eligible && 'opacity-50 grayscale',
              matchedBoard?.name === board.name && 'border-accent bg-accent-glow'
            )}
          >
            <div className="flex justify-between items-start">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-mono font-bold text-text">{board.name}</span>
                <span className="text-[10px] text-text3 font-mono uppercase tracking-tight">{board.chip}</span>
                <span className="text-[9px] px-1.5 py-0.5 bg-borderSubtle text-textSecondary rounded-sm mt-1 w-fit">{board.arch}</span>
              </div>
              <div className="flex flex-col gap-1 items-end">
                {board.is_best_affordable && <Badge variant="best" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">VALUE_PICK</Badge>}
                {board.is_most_efficient && <Badge variant="eff" className="bg-cyan-500/10 text-cyan-400 border-cyan-500/20">EFFICIENCY_MATCH</Badge>}
                {!board.eligible && <Badge variant="fail">INELIGIBLE</Badge>}
                {matchedBoard?.name === board.name && <Badge variant="active">MATCHED</Badge>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[9px] text-text3 font-mono uppercase">SRAM_ADDR</span>
                <span className="text-xs font-mono text-blue font-bold">{board.ram_kb} KB</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[9px] text-text3 font-mono uppercase">FLASH_STORAGE</span>
                <span className="text-xs font-mono text-amber font-bold">{board.flash_kb} KB</span>
              </div>
            </div>

            <Button 
              variant={matchedBoard?.name === board.name ? 'primary' : 'outline'} 
              size="sm" 
              className="w-full" 
              disabled={!board.eligible}
              onClick={() => handleInitialize(board)}
            >
              {matchedBoard?.name === board.name ? 'RE-INITIALIZE' : 'INITIALIZE_MATCH'}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
