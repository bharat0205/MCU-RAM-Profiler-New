import React from 'react';
import { cn } from '@/src/lib/utils';

interface BadgeProps {
  variant?: 'pass' | 'fail' | 'optimal' | 'high' | 'med' | 'low' | 'best' | 'eff' | 'stable' | 'active';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'active', children, className }) => {
  const variants = {
    pass: 'border-accent/30 bg-accent/10 text-accent',
    optimal: 'border-accent/30 bg-accent/10 text-accent',
    eff: 'border-accent/30 bg-accent/10 text-accent',
    stable: 'border-accent/30 bg-accent/10 text-accent',
    active: 'bg-accent text-[#050f09] border-accent',
    fail: 'border-danger/30 bg-danger/10 text-danger',
    high: 'border-danger/30 bg-danger/10 text-danger',
    med: 'border-amber/30 bg-amber/10 text-amber',
    best: 'border-amber/30 bg-amber/10 text-amber',
    low: 'border-blue/30 bg-blue/10 text-blue',
  };

  return (
    <span className={cn(
      'inline-flex items-center px-1.5 py-0.5 rounded-sm border text-[9px] font-mono font-bold uppercase tracking-wider',
      variants[variant],
      className
    )}>
      {children}
    </span>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'danger';
  size?: 'sm' | 'md';
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', size = 'md', className, ...props }) => {
  const variants = {
    primary: 'bg-accent text-[#050f09] hover:bg-accent/90 border-accent',
    outline: 'bg-transparent text-text2 border-border2 hover:bg-raised hover:text-text',
    danger: 'bg-transparent text-danger border-danger hover:bg-danger/10',
  };

  const sizes = {
    sm: 'px-2 py-1 text-[10px]',
    md: 'px-4 py-1.5 text-[11px]',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-sm border font-mono font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
};

export const StatCard: React.FC<{ label: string; value: string | number; sub?: string; color?: 'green' | 'blue' | 'amber' | 'red' }> = ({ label, value, sub, color = 'green' }) => {
  const colors = {
    green: 'text-accent',
    blue: 'text-blue',
    amber: 'text-amber',
    red: 'text-danger',
  };

  return (
    <div className="bg-surface border border-border p-3 rounded-sm flex flex-col gap-1">
      <span className="text-[9px] text-text3 font-mono uppercase tracking-wider">{label}</span>
      <span className={cn('text-2xl font-mono font-bold leading-none', colors[color])}>{value}</span>
      {sub && <span className="text-[9px] text-text3 font-mono">{sub}</span>}
    </div>
  );
};

export const ProgressBar: React.FC<{ value: number; color?: 'accent' | 'amber' | 'danger'; animated?: boolean; label?: string }> = ({ value, color = 'accent', animated, label }) => {
  const colors = {
    accent: 'bg-accent',
    amber: 'bg-amber',
    danger: 'bg-danger',
  };

  return (
    <div className="w-full flex flex-col gap-1">
      {label && <div className="flex justify-between text-[9px] text-text3 font-mono uppercase"><span>{label}</span><span>{Math.round(value)}%</span></div>}
      <div className="h-1 w-full bg-border2 rounded-full overflow-hidden">
        <div 
          className={cn('h-full transition-all duration-300', colors[color], animated && 'animate-pulse')} 
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }} 
        />
      </div>
    </div>
  );
};
