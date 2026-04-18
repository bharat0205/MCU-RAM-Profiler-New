import React, { useEffect, useRef } from 'react';
import { LogEntry } from '@/src/types';
import { cn } from '@/src/lib/utils';

export const Terminal: React.FC<{ lines: LogEntry[]; autoScroll?: boolean }> = ({ lines, autoScroll = true }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines, autoScroll]);

  return (
    <div 
      ref={scrollRef}
      className="bg-[#050809] border border-border rounded-sm p-2 h-full overflow-y-auto font-mono text-[10px] leading-[1.9]"
    >
      {lines.map((line, i) => (
        <div key={i} className="flex gap-2">
          <span className="text-text3 shrink-0">[{line.timestamp}]</span>
          <span className={cn(
            line.type === 'cmd' ? 'text-accent' : 
            line.type === 'err' ? 'text-danger' : 'text-text3'
          )}>
            {line.type === 'cmd' && '> '}
            {line.text}
          </span>
        </div>
      ))}
    </div>
  );
};

export const CodeBlock: React.FC<{ data: any }> = ({ data }) => {
  const json = JSON.stringify(data, null, 2);
  
  // Very basic syntax highlighting simulation
  const highlighted = json.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      let cls = 'text-accent'; // value
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'text-blue'; // key
        } else {
          cls = 'text-amber'; // string
        }
      } else if (/true|false/.test(match)) {
        cls = 'text-blue';
      } else if (/null/.test(match)) {
        cls = 'text-text3';
      }
      return `<span class="${cls}">${match}</span>`;
    }
  );

  return (
    <pre 
      className="bg-[#050809] border border-border rounded-sm p-3 font-mono text-[10px] overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: highlighted }}
    />
  );
};
