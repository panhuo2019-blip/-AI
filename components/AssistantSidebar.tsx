
import React from 'react';
import { Assistant } from '../types';
import { Bot, Plus, Sparkles } from 'lucide-react';

interface AssistantSidebarProps {
  assistants: Assistant[];
  activeId: string;
  onSelect: (id: string) => void;
  onOpenSettings: () => void;
}

const AssistantSidebar: React.FC<AssistantSidebarProps> = ({ assistants, activeId, onSelect, onOpenSettings }) => {
  return (
    <div className="w-64 bg-dark-900 border-r border-dark-700 flex flex-col h-full flex-shrink-0">
      <div className="p-4 border-b border-dark-700 flex items-center space-x-3">
        <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-primary-500/20">
          <Sparkles size={18} className="text-white" />
        </div>
        <h1 className="font-bold text-white tracking-tight text-sm">Gemini Artist</h1>
      </div>

      <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1 scrollbar-thin">
        <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase">Assistants</div>
        {assistants.map((assistant) => (
          <button
            key={assistant.id}
            onClick={() => onSelect(assistant.id)}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition-all ${
              activeId === assistant.id
                ? 'bg-primary-900/20 text-primary-400 border border-primary-900/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-dark-800 border border-transparent'
            }`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
               activeId === assistant.id ? 'bg-primary-600/20' : 'bg-dark-800'
            }`}>
              <Bot size={16} />
            </div>
            <div className="flex flex-col items-start overflow-hidden">
              <span className="font-medium truncate w-full text-left">{assistant.name}</span>
              <span className="text-[10px] opacity-60 truncate w-full text-left">{assistant.model}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="p-3 border-t border-dark-700">
        <button 
          onClick={onOpenSettings}
          className="w-full flex items-center justify-center gap-2 bg-dark-800 hover:bg-dark-700 text-slate-300 py-2 rounded-lg text-xs font-medium transition-colors border border-dark-700"
        >
          <Plus size={14} /> Configure / Add
        </button>
      </div>
    </div>
  );
};

export default AssistantSidebar;
