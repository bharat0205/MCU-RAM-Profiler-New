import React from 'react';
import { cn } from '@/src/lib/utils';

export const FormInput: React.FC<{ 
  label: string; 
  value: string | number; 
  onChange: (val: any) => void; 
  placeholder?: string; 
  helper?: string; 
  type?: string;
}> = ({ label, value, onChange, placeholder, helper, type = 'text' }) => {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] text-text2 font-mono uppercase tracking-wider">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-raised border border-border2 rounded-sm px-2 py-1.5 font-mono text-[11px] text-text focus:border-accent outline-none transition-colors"
      />
      {helper && <span className="text-[9px] text-text3 font-mono">{helper}</span>}
    </div>
  );
};

export const RangeSlider: React.FC<{
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  unit?: string;
}> = ({ label, min, max, step, value, onChange, unit }) => {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between items-center">
        <label className="text-[10px] text-text2 font-mono uppercase tracking-wider">{label}</label>
        <span className="text-[11px] text-accent font-mono">{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1 bg-border2 rounded-full appearance-none cursor-pointer accent-accent"
      />
    </div>
  );
};

export const Toggle: React.FC<{
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, checked, onChange }) => {
  return (
    <div className="flex justify-between items-center">
      <label className="text-[10px] text-text2 font-mono uppercase tracking-wider">{label}</label>
      <button
        onClick={() => onChange(!checked)}
        className={cn(
          'w-8 h-4 rounded-full border transition-colors relative',
          checked ? 'bg-accent/20 border-accent' : 'bg-raised border-border2'
        )}
      >
        <div className={cn(
          'absolute top-0.5 w-2.5 h-2.5 rounded-full transition-all',
          checked ? 'right-0.5 bg-accent' : 'left-0.5 bg-text3'
        )} />
      </button>
    </div>
  );
};
