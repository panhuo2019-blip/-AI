
import React, { useState } from 'react';
import { X, Play, FileJson, Download } from 'lucide-react';
import { BatchTask } from '../types';
import { BATCH_TEMPLATE } from '../constants';

interface BatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartBatch: (tasks: BatchTask[]) => void;
}

const BatchModal: React.FC<BatchModalProps> = ({ isOpen, onClose, onStartBatch }) => {
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleStart = () => {
    setError('');
    try {
      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed)) {
        throw new Error("Input must be a JSON array");
      }
      // Simple validation
      const tasks: BatchTask[] = parsed.map((item, idx) => {
        if (!item.description && !item.prompt) throw new Error(`Item at index ${idx} missing description`);
        return {
          id: item.id || idx,
          description: item.description || item.prompt,
          attachment: item.attachment
        };
      });

      if (tasks.length === 0) throw new Error("Array is empty");
      
      onStartBatch(tasks);
      onClose();
    } catch (err: any) {
      setError(err.message || "Invalid JSON format");
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([BATCH_TEMPLATE], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'batch_template.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-dark-800 border border-dark-700 rounded-xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden">
        
        <div className="p-4 border-b border-dark-700 flex justify-between items-center bg-dark-900">
          <div className="flex items-center gap-2 text-white">
            <FileJson size={20} className="text-primary-500" />
            <h3 className="font-semibold">Batch Processing</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-400">
            Paste a JSON array of tasks. The AI will process them sequentially.
          </p>
          
          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            className="w-full h-64 bg-dark-900 border border-dark-700 rounded-lg p-3 text-xs font-mono text-slate-300 focus:outline-none focus:border-primary-500 resize-none"
            placeholder={BATCH_TEMPLATE}
          />

          {error && (
            <div className="p-3 bg-red-900/20 border border-red-900/50 rounded text-red-400 text-xs">
              Error: {error}
            </div>
          )}

          <div className="flex justify-between items-center">
            <button 
              onClick={handleDownloadTemplate}
              className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1 hover:underline"
            >
              <Download size={14} /> Download Template
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-dark-700 bg-dark-900 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleStart}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium rounded-lg transition-colors shadow-lg shadow-primary-900/20"
          >
            <Play size={16} /> Start Batch
          </button>
        </div>

      </div>
    </div>
  );
};

export default BatchModal;
