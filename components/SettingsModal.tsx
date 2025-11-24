
import React, { useState, useEffect } from 'react';
import { X, Save, Key, Cpu, Folder, Plus, Trash2, Edit2, User, MessageSquare } from 'lucide-react';
import { AppConfig, Assistant } from '../types';
import { generateId } from '../services/api';

interface SettingsModalProps {
  isOpen: boolean;
  config: AppConfig;
  onSave: (config: AppConfig) => void;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, config, onSave, onClose }) => {
  const [localConfig, setLocalConfig] = useState<AppConfig>(config);
  const [activeTab, setActiveTab] = useState<'general' | 'assistants'>('general');
  const [editingAssistantId, setEditingAssistantId] = useState<string | null>(null);

  useEffect(() => {
    setLocalConfig(config);
  }, [config, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(localConfig);
    onClose();
  };

  const handleAddAssistant = () => {
    const newAssistant: Assistant = {
      id: generateId(),
      name: 'New Assistant',
      model: 'google/gemini-2.5-flash-image',
      systemPrompt: 'You are a helpful AI assistant.',
      historyLimit: 10
    };
    setLocalConfig(prev => ({
      ...prev,
      assistants: [...prev.assistants, newAssistant]
    }));
    setEditingAssistantId(newAssistant.id);
  };

  const handleDeleteAssistant = (id: string) => {
    if (localConfig.assistants.length <= 1) {
      alert("You must have at least one assistant.");
      return;
    }
    setLocalConfig(prev => ({
      ...prev,
      assistants: prev.assistants.filter(a => a.id !== id)
    }));
  };

  const updateAssistant = (id: string, field: keyof Assistant, value: any) => {
    setLocalConfig(prev => ({
      ...prev,
      assistants: prev.assistants.map(a => 
        a.id === id ? { ...a, [field]: value } : a
      )
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-dark-800 border border-dark-700 rounded-xl shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 border-b border-dark-700 flex justify-between items-center bg-dark-900">
          <h3 className="font-semibold text-white">Settings</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-dark-700 bg-dark-900/50">
          <button
            onClick={() => setActiveTab('general')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'general' 
                ? 'text-primary-500 border-b-2 border-primary-500 bg-dark-800' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            General
          </button>
          <button
            onClick={() => setActiveTab('assistants')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'assistants' 
                ? 'text-primary-500 border-b-2 border-primary-500 bg-dark-800' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Assistants
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-2">
                  <Key size={14} /> OpenRouter API Key
                </label>
                <input
                  type="password"
                  value={localConfig.apiKey}
                  onChange={(e) => setLocalConfig({...localConfig, apiKey: e.target.value})}
                  className="w-full bg-dark-900 border border-dark-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all placeholder-slate-600"
                  placeholder="sk-or-..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-2">
                  <Folder size={14} /> Image Save Directory (Path)
                </label>
                <input
                  type="text"
                  value={localConfig.imageSavePath}
                  onChange={(e) => setLocalConfig({...localConfig, imageSavePath: e.target.value})}
                  className="w-full bg-dark-900 border border-dark-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                  placeholder="C:/Users/Name/Pictures (For reference only)"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Note: Browsers cannot write directly to local paths due to security. This path is stored for reference/batch processing context.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'assistants' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center mb-4">
                 <h4 className="text-sm font-bold text-slate-300">Manage Assistants</h4>
                 <button 
                  onClick={handleAddAssistant}
                  className="flex items-center gap-1 text-xs bg-primary-600 hover:bg-primary-500 text-white px-3 py-1.5 rounded transition-colors"
                 >
                   <Plus size={14} /> Add New
                 </button>
              </div>

              <div className="space-y-4">
                {localConfig.assistants.map((assistant) => (
                  <div key={assistant.id} className="bg-dark-900 border border-dark-700 rounded-lg overflow-hidden">
                    
                    {/* Assistant Header */}
                    <div 
                      className="p-3 bg-dark-900/50 flex justify-between items-center cursor-pointer hover:bg-dark-800 transition-colors"
                      onClick={() => setEditingAssistantId(editingAssistantId === assistant.id ? null : assistant.id)}
                    >
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-primary-500" />
                        <span className="font-medium text-sm text-white">{assistant.name}</span>
                        <span className="text-[10px] text-slate-500 bg-dark-800 px-2 py-0.5 rounded">{assistant.model}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Edit2 size={14} className="text-slate-500" />
                        {localConfig.assistants.length > 1 && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteAssistant(assistant.id); }}
                            className="p-1 text-slate-500 hover:text-red-400"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Assistant Edit Form */}
                    {editingAssistantId === assistant.id && (
                      <div className="p-4 border-t border-dark-700 space-y-4 bg-dark-800/30 animate-in fade-in slide-in-from-top-2">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Name</label>
                            <input 
                              type="text" 
                              value={assistant.name}
                              onChange={(e) => updateAssistant(assistant.id, 'name', e.target.value)}
                              className="w-full bg-dark-900 border border-dark-700 rounded px-2 py-1.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Model ID</label>
                            <input 
                              type="text" 
                              value={assistant.model}
                              onChange={(e) => updateAssistant(assistant.id, 'model', e.target.value)}
                              className="w-full bg-dark-900 border border-dark-700 rounded px-2 py-1.5 text-xs text-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">System Prompt</label>
                          <textarea 
                            value={assistant.systemPrompt}
                            onChange={(e) => updateAssistant(assistant.id, 'systemPrompt', e.target.value)}
                            className="w-full bg-dark-900 border border-dark-700 rounded px-2 py-1.5 text-xs text-white h-20 resize-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 flex items-center gap-2">
                            <MessageSquare size={12} /> Context Limit (Rounds)
                          </label>
                          <input 
                            type="number" 
                            min="1"
                            max="50"
                            value={assistant.historyLimit}
                            onChange={(e) => updateAssistant(assistant.id, 'historyLimit', parseInt(e.target.value))}
                            className="w-full bg-dark-900 border border-dark-700 rounded px-2 py-1.5 text-xs text-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-dark-700 bg-dark-900 flex justify-end gap-3 flex-none">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium rounded-lg transition-colors shadow-lg shadow-primary-900/20"
          >
            <Save size={16} /> Save Changes
          </button>
        </div>

      </div>
    </div>
  );
};

export default SettingsModal;
