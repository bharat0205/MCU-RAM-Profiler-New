import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  name?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`ErrorBoundary caught an error in ${this.props.name || 'component'}:`, error, errorInfo);
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="p-6 m-4 bg-[#0a0f0d] border border-red-900/30 rounded-sm shadow-sm flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-red-500 font-mono text-xs font-bold uppercase tracking-widest">
              Critical Error in {this.props.name ? `<${this.props.name}>` : 'Component'}
            </h2>
            <div className="h-[1px] w-full bg-red-900/20" />
          </div>
          <p className="text-red-400/70 text-[11px] font-mono leading-relaxed bg-red-950/20 p-3 rounded-sm border border-red-900/10">
            {this.state.error?.message || 'Unknown execution failure. Stack trace dumped to console.'}
          </p>
          <button
            onClick={this.handleReset}
            className="self-start px-3 py-1.5 bg-red-900/20 text-red-400 border border-red-800/30 rounded-sm hover:bg-red-900/40 transition-all text-[10px] font-mono uppercase tracking-wider"
          >
            Reset Component State
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
