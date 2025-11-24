
import React, { useState, useEffect, useRef } from 'react';
import { Send, Settings, Terminal, Loader2, Eraser, ImagePlus, ListChecks, Paperclip, X } from 'lucide-react';
import { Message, LogEntry, AppConfig, Assistant, BatchTask } from './types';
import { DEFAULT_API_KEY, DEFAULT_MODEL, DEFAULT_ASSISTANTS } from './constants';
import { sendMessageToOpenRouter, generateId } from './services/api';
import ChatBubble from './components/ChatBubble';
import LogViewer from './components/LogViewer';
import SettingsModal from './components/SettingsModal';
import AssistantSidebar from './components/AssistantSidebar';
import BatchModal from './components/BatchModal';

const App: React.FC = () => {
  // --- Config State ---
  const [config, setConfig] = useState<AppConfig>({
    apiKey: DEFAULT_API_KEY,
    imageSavePath: '',
    assistants: DEFAULT_ASSISTANTS
  });
  
  // Ensure we have a valid active ID
  const [activeAssistantId, setActiveAssistantId] = useState<string>(DEFAULT_ASSISTANTS[0].id);

  // --- Session State ---
  // Store messages per assistant ID
  const [sessions, setSessions] = useState<Record<string, Message[]>>({
    [DEFAULT_ASSISTANTS[0].id]: [{
      role: 'assistant',
      content: "Hello! I'm ready to help you draw or chat. Select an assistant from the sidebar to get started.",
      timestamp: Date.now()
    }]
  });

  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // --- Attachment State ---
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  
  // --- Batch State ---
  const [batchQueue, setBatchQueue] = useState<BatchTask[]>([]);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  const [currentBatchIndex, setCurrentBatchIndex] = useState(0);

  // --- UI State ---
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to get current assistant
  const currentAssistant = config.assistants.find(a => a.id === activeAssistantId) || config.assistants[0];
  const currentMessages = sessions[activeAssistantId] || [];

  // Auto-scroll
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentMessages, activeAssistantId]);

  // Logging
  const addLog = (log: LogEntry) => {
    setLogs(prev => [...prev, log]);
  };

  // Switch Assistant
  const handleSelectAssistant = (id: string) => {
    setActiveAssistantId(id);
    if (!sessions[id]) {
      setSessions(prev => ({
        ...prev,
        [id]: []
      }));
    }
  };

  // --- Messaging Logic ---

  const appendMessage = (assistantId: string, msg: Message) => {
    setSessions(prev => ({
      ...prev,
      [assistantId]: [...(prev[assistantId] || []), msg]
    }));
  };

  const processMessage = async (assistant: Assistant, userContent: string, attachments: string[] = []) => {
    setIsLoading(true);
    const userMsg: Message = {
      role: 'user',
      content: userContent,
      timestamp: Date.now(),
      images: attachments
    };

    appendMessage(assistant.id, userMsg);

    try {
      // Get history based on limit (exclude system messages if we handled them in API service, 
      // but here we just slice the last N pairs)
      // We need to fetch the LATEST state of messages for this assistant
      const allMessages = [...(sessions[assistant.id] || []), userMsg];
      
      // Calculate start index to keep history limit
      // Each round is 2 messages (User + AI), roughly. 
      // We want `historyLimit * 2` messages + current one.
      const historyCount = assistant.historyLimit * 2;
      const contextMessages = allMessages.slice(-historyCount);
      
      const responseContent = await sendMessageToOpenRouter(
        contextMessages,
        config.apiKey,
        assistant.model,
        assistant.systemPrompt,
        addLog
      );

      const aiMsg: Message = {
        role: 'assistant',
        content: responseContent,
        timestamp: Date.now()
      };

      appendMessage(assistant.id, aiMsg);
    } catch (error) {
      const errorMsg: Message = {
        role: 'system',
        content: `Error: Something went wrong. Check the logs for details.`,
        timestamp: Date.now()
      };
      appendMessage(assistant.id, errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() && pendingImages.length === 0) return;
    if (isLoading) return;

    // Standard Message
    const text = inputValue;
    const images = [...pendingImages];
    
    // Reset input
    setInputValue('');
    setPendingImages([]);

    await processMessage(currentAssistant, text, images);
  };

  const handleClearChat = () => {
    setSessions(prev => ({
      ...prev,
      [activeAssistantId]: []
    }));
    addLog({
      id: generateId(),
      timestamp: new Date().toISOString(),
      type: 'info',
      summary: `Chat Cleared for ${currentAssistant.name}`,
      details: {}
    });
  };

  // --- Batch Processing Logic ---

  useEffect(() => {
    const runBatch = async () => {
      if (isBatchProcessing && batchQueue.length > 0 && !isLoading) {
        if (currentBatchIndex < batchQueue.length) {
          const task = batchQueue[currentBatchIndex];
          
          let content = `[Batch Task ID: ${task.id}]\n${task.description}`;
          if (task.attachment) {
            content += `\n\n[Attachment Reference: ${task.attachment}]`;
          }

          // Note: If attachment is a URL/Base64, we could try to put it in images array.
          // For now, handling as text reference per user prompt structure unless it's explicitly a data URI
          const imgs: string[] = [];
          if (task.attachment && task.attachment.startsWith('data:image')) {
             imgs.push(task.attachment);
          }

          await processMessage(currentAssistant, content, imgs);
          
          setCurrentBatchIndex(prev => prev + 1);
        } else {
          // Done
          setIsBatchProcessing(false);
          setBatchQueue([]);
          setCurrentBatchIndex(0);
          addLog({
            id: generateId(),
            timestamp: new Date().toISOString(),
            type: 'info',
            summary: 'Batch Processing Complete',
            details: {}
          });
        }
      }
    };

    runBatch();
  }, [isBatchProcessing, batchQueue, currentBatchIndex, isLoading]);

  const startBatch = (tasks: BatchTask[]) => {
    setBatchQueue(tasks);
    setCurrentBatchIndex(0);
    setIsBatchProcessing(true);
    setInputValue(''); // Clear input if any
  };

  // --- Image Handling ---

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (ev.target?.result) {
            setPendingImages(prev => [...prev, ev.target!.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (blob) {
           const reader = new FileReader();
           reader.onload = (ev) => {
             if (ev.target?.result) {
               setPendingImages(prev => [...prev, ev.target!.result as string]);
             }
           };
           reader.readAsDataURL(blob);
        }
      }
    }
  };

  return (
    <div className="flex h-screen bg-dark-900 text-slate-200 font-sans overflow-hidden">
      
      {/* Sidebar */}
      <AssistantSidebar 
        assistants={config.assistants}
        activeId={activeAssistantId}
        onSelect={handleSelectAssistant}
        onOpenSettings={() => setShowSettings(true)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative min-w-0">
        
        {/* Navbar */}
        <header className="flex-none h-14 border-b border-dark-700 bg-dark-900/50 backdrop-blur-md flex items-center justify-between px-4 z-20">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-white truncate">{currentAssistant.name}</h2>
            {isBatchProcessing && (
              <span className="text-[10px] bg-primary-900 text-primary-300 px-2 py-0.5 rounded-full border border-primary-700 animate-pulse">
                Batch Processing ({currentBatchIndex}/{batchQueue.length})
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button 
              onClick={handleClearChat}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-dark-800 rounded-lg transition-colors"
              title="Clear History"
            >
              <Eraser size={18} />
            </button>
            <button 
              onClick={() => setShowLogs(!showLogs)}
              className={`p-2 rounded-lg transition-colors flex items-center gap-2 ${
                showLogs ? 'bg-primary-900/30 text-primary-400' : 'text-slate-400 hover:text-white hover:bg-dark-800'
              }`}
              title="Toggle Debug Logs"
            >
              <Terminal size={18} />
            </button>
            <button 
              onClick={() => setShowSettings(true)}
              className="p-2 text-slate-400 hover:text-white hover:bg-dark-800 rounded-lg transition-colors"
              title="Configuration"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 scrollbar-thin relative">
          {currentMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-4">
              <ImagePlus size={48} className="opacity-50" />
              <p>Start a conversation with {currentAssistant.name}</p>
            </div>
          ) : (
            currentMessages.map((msg, idx) => (
              <ChatBubble key={idx} message={msg} />
            ))
          )}
          
          {isLoading && (
            <div className="flex justify-start w-full mb-6">
               <div className="bg-dark-800 border border-dark-700 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin text-primary-500" />
                  <span className="text-sm text-slate-400">Thinking...</span>
               </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="flex-none p-4 bg-gradient-to-t from-dark-900 via-dark-900 to-transparent">
          
          {/* Pending Images Preview */}
          {pendingImages.length > 0 && (
            <div className="flex gap-2 mb-2 px-2 overflow-x-auto">
              {pendingImages.map((img, i) => (
                <div key={i} className="relative group">
                  <img src={img} alt="preview" className="h-16 w-16 object-cover rounded border border-dark-600" />
                  <button 
                    onClick={() => setPendingImages(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="relative max-w-4xl mx-auto flex items-end gap-2 bg-dark-800 border border-dark-700 rounded-xl p-2 shadow-xl focus-within:ring-1 focus-within:ring-primary-500/50 transition-all">
            
            <button 
              onClick={() => setShowBatchModal(true)}
              className={`p-3 text-slate-500 transition-colors ${isBatchProcessing ? 'text-primary-500' : 'hover:text-primary-400'}`}
              title="Batch Process Tasks"
              disabled={isBatchProcessing}
            >
              <ListChecks size={20} />
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-3 text-slate-500 hover:text-white transition-colors"
              title="Upload Image"
            >
              <Paperclip size={20} />
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                multiple 
                onChange={handleImageUpload} 
              />
            </button>

            <div className="flex-1 relative">
               {isBatchProcessing && (
                 <div className="absolute inset-0 bg-dark-800 z-10 flex items-center px-3 text-sm text-primary-400 italic">
                   Batch processing active... please wait.
                 </div>
               )}
               <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={isBatchProcessing ? "Processing batch..." : "Type a message or paste an image..."}
                className="w-full bg-transparent border-none text-slate-200 placeholder-slate-500 focus:ring-0 resize-none py-3 max-h-32 min-h-[44px]"
                rows={1}
                style={{ height: 'auto', minHeight: '2.5rem' }}
                disabled={isBatchProcessing}
              />
            </div>

            <button
              onClick={handleSendMessage}
              disabled={isLoading || (!inputValue.trim() && pendingImages.length === 0) || isBatchProcessing}
              className={`p-3 rounded-lg transition-all ${
                isLoading || (!inputValue.trim() && pendingImages.length === 0) || isBatchProcessing
                  ? 'bg-dark-700 text-slate-500 cursor-not-allowed' 
                  : 'bg-primary-600 text-white hover:bg-primary-500 shadow-lg shadow-primary-600/20'
              }`}
            >
              <Send size={20} />
            </button>
          </div>
          <div className="text-center mt-2">
            <p className="text-[10px] text-slate-500">
              {config.imageSavePath ? `Save Path: ${config.imageSavePath} • ` : ''} 
              Powered by OpenRouter
            </p>
          </div>
        </div>

        {/* Log Viewer Overlay */}
        <LogViewer 
          logs={logs} 
          isVisible={showLogs} 
          onClose={() => setShowLogs(false)} 
          onClear={() => setLogs([])}
        />
      </div>

      {/* Modals */}
      <SettingsModal 
        isOpen={showSettings} 
        config={config} 
        onSave={(newConfig) => setConfig(newConfig)} 
        onClose={() => setShowSettings(false)} 
      />

      <BatchModal 
        isOpen={showBatchModal}
        onClose={() => setShowBatchModal(false)}
        onStartBatch={startBatch}
      />
    </div>
  );
};

export default App;
