import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';
import { Terminal, XCircle, ArrowUpCircle, ArrowDownCircle, Info } from 'lucide-react';

interface LogViewerProps {
  logs: LogEntry[];
  isVisible: boolean;
  onClose: () => void;
  onClear: () => void;
}

const LogViewer: React.FC<LogViewerProps> = ({ logs, isVisible, onClose, onClear }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isVisible && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isVisible]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full md:w-[500px] bg-dark-800 border-l border-dark-700 shadow-2xl flex flex-col z-50 transform transition-transform duration-300 ease-in-out">
      {/* Header */}
      <div className="p-4 border-b border-dark-700 flex items-center justify-between bg-dark-900">
        <div className="flex items-center space-x-2 text-primary-500">
          <Terminal size={20} />
          <h2 className="font-mono font-bold text-sm">SYSTEM LOGS</h2>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={onClear}
            className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-dark-700 transition-colors"
          >
            Clear
          </button>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <XCircle size={20} />
          </button>
        </div>
      </div>

      {/* Log Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin font-mono text-xs">
        {logs.length === 0 && (
          <div className="text-slate-500 text-center mt-10 italic">
            Waiting for network activity...
          </div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="bg-dark-900 rounded border border-dark-700 overflow-hidden">
            <div className={`p-2 flex items-center justify-between border-b border-dark-700 ${
              log.type === 'error' ? 'bg-red-900/20 text-red-400' : 
              log.type === 'request' ? 'bg-blue-900/20 text-blue-400' :
              log.type === 'response' ? 'bg-green-900/20 text-green-400' :
              'text-slate-400'
            }`}>
              <div className="flex items-center space-x-2">
                {log.type === 'request' && <ArrowUpCircle size={14} />}
                {log.type === 'response' && <ArrowDownCircle size={14} />}
                {log.type === 'error' && <XCircle size={14} />}
                {log.type === 'info' && <Info size={14} />}
                <span className="font-bold uppercase">{log.type}</span>
                <span className="text-slate-500">|</span>
                <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
              </div>
            </div>
            <div className="p-3">
              <div className="mb-2 font-semibold text-slate-200">{log.summary}</div>
              <pre className="text-[10px] leading-relaxed text-slate-400 overflow-x-auto">
                {JSON.stringify(log.details, null, 2)}
              </pre>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default LogViewer;