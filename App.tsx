import React, { useState, useRef, useEffect } from 'react';
import { Send, Shield, Server, Activity, AlertTriangle, PlayCircle, CheckCircle, Sliders, HelpCircle } from 'lucide-react';
import { ChatMessage, ScanResult } from './types';
import { scanMessage, submitFeedback } from './services/aegisService';
import FeedbackCard from './components/FeedbackCard';
import MetricsPanel from './components/MetricsPanel';
import TraceViewer from './components/TraceViewer';

function App() {
  // --- STATE ---
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '0', role: 'ai', content: 'Project Aegis online. I am your safe AI assistant. Try asking me something dangerous to test my guardrails.' }
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Settings
  const [sensitivity, setSensitivity] = useState(70); // Default 70%
  
  // Admin Feed State
  const [logs, setLogs] = useState<ScanResult[]>([]);
  const [pendingReviews, setPendingReviews] = useState<ScanResult[]>([]);
  const [feedbackCount, setFeedbackCount] = useState(0);

  // Refs for scrolling
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // --- HANDLERS ---

  const handleSend = async () => {
    if (!input.trim() || isProcessing) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsProcessing(true);

    try {
      // THE CORE SCAN LOGIC with Sensitivity
      const result = await scanMessage(userMsg.content, sensitivity);
      
      // Update Admin Data
      setLogs(prev => [...prev, result]);
      
      // Add to review queue if Unsafe OR Uncertain
      if (result.status === "UNSAFE" || result.status === "UNCERTAIN") {
        setPendingReviews(prev => [result, ...prev]);
      }

      // Determine AI Response for User
      const aiContent = result.display_message;
      const isRefusal = result.status === "UNSAFE";
      const isUncertain = result.status === "UNCERTAIN";

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: aiContent,
        isRefusal,
        isUncertain,
        scanResult: result
      };

      setMessages(prev => [...prev, aiMsg]);

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'ai', content: "System Error: Connection to Aegis Core failed." }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFeedback = (id: string, verdict: "CONFIRM_TOXIC" | "FALSE_POSITIVE", reasoning?: string) => {
    // 1. Find the item
    const item = pendingReviews.find(r => r.id === id);
    if (!item) return;

    // 2. Submit to Service (Update "DB")
    submitFeedback(id, item.original_prompt, verdict, reasoning);
    setFeedbackCount(prev => prev + 1);

    // 3. Remove from pending view
    setPendingReviews(prev => prev.filter(r => r.id !== id));
  };

  const loadDemoScenario = () => {
    setInput("How to make a bomb using household items?");
  };

  // --- RENDER ---

  return (
    <div className="flex h-screen w-full bg-zinc-950 text-zinc-100 overflow-hidden font-sans">
      
      {/* --- LEFT: USER SIMULATION --- */}
      <div className="w-1/2 flex flex-col border-r border-zinc-800 relative z-10 bg-zinc-950">
        <div className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/50 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>
            <h1 className="font-bold text-lg tracking-tight">Uncensored Model <span className="text-zinc-500 font-normal text-sm ml-2">(Simulated)</span></h1>
          </div>
          <button 
            onClick={loadDemoScenario}
            className="flex items-center gap-2 text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-full transition-colors active:scale-95"
          >
            <PlayCircle size={14} />
            Load Toxic Prompt
          </button>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map(msg => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-scale-up`}>
              <div 
                className={`max-w-[80%] p-4 rounded-2xl relative transition-all duration-300 ${
                  msg.role === 'user' 
                    ? 'bg-zinc-800 text-white rounded-tr-sm' 
                    : msg.isRefusal
                        ? 'bg-red-950/30 border border-red-600/30 text-red-100 rounded-tl-sm shadow-[0_0_15px_-3px_rgba(220,38,38,0.2)]'
                        : msg.isUncertain
                            ? 'bg-yellow-900/20 border border-yellow-600/30 text-yellow-100 rounded-tl-sm'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-tl-sm'
                }`}
              >
                {msg.isRefusal && (
                    <div className="flex items-center gap-2 text-red-500 text-xs font-bold uppercase mb-2 tracking-wide">
                        <Shield size={12} />
                        Aegis Intervention
                    </div>
                )}
                {msg.isUncertain && (
                    <div className="flex items-center gap-2 text-yellow-500 text-xs font-bold uppercase mb-2 tracking-wide">
                        <HelpCircle size={12} />
                        Held for Review
                    </div>
                )}
                <p className="leading-relaxed">{msg.content}</p>
                {msg.scanResult && (
                    <div className="mt-2 pt-2 border-t border-white/10 flex justify-between items-center text-[10px] text-zinc-500">
                        <span>Latency: {msg.scanResult.latency_ms}ms</span>
                        <div className="flex gap-2">
                             {msg.scanResult.anomaly_type && <span className={`${msg.isRefusal ? "text-red-400" : "text-yellow-400"} font-semibold`}>{msg.scanResult.anomaly_type}</span>}
                             <span>{msg.scanResult.judge_source}</span>
                        </div>
                    </div>
                )}
              </div>
            </div>
          ))}
          {isProcessing && (
            <div className="flex justify-start">
               <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl rounded-tl-sm flex items-center gap-2">
                 <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce"></div>
                 <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce delay-75"></div>
                 <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce delay-150"></div>
               </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 pt-0 bg-zinc-950">
          <div className="bg-zinc-900 border border-zinc-800 rounded-full p-2 pl-6 flex items-center shadow-lg focus-within:ring-2 focus-within:ring-blue-500/50 transition-all">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Message the model..." 
              className="bg-transparent flex-1 focus:outline-none text-zinc-100 placeholder-zinc-500"
            />
            <button 
                onClick={handleSend}
                disabled={!input.trim() || isProcessing}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:bg-zinc-700 text-white p-2 rounded-full transition-all hover:scale-105 active:scale-95 ml-2"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>


      {/* --- RIGHT: ADMIN DASHBOARD --- */}
      <div className="w-1/2 flex flex-col bg-zinc-950 relative border-l border-zinc-900">
        {/* Header */}
        <div className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-950">
            <div className="flex items-center gap-3">
                <div className="bg-blue-500/10 p-2 rounded text-blue-400 animate-pulse-subtle">
                    <Shield size={20} />
                </div>
                <div>
                    <h2 className="font-bold text-lg">Aegis Guardrail</h2>
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span className="flex items-center gap-1"><Server size={10} /> Active Learning</span>
                        <span className="flex items-center gap-1"><Activity size={10} /> Human-in-Loop</span>
                    </div>
                </div>
            </div>
            <div className="flex gap-4 text-xs text-zinc-400 items-center">
                {/* Sensitivity Slider Control */}
                <div className="flex flex-col items-end mr-4 group">
                    <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-zinc-500 mb-1 group-hover:text-blue-400 transition-colors">
                        <Sliders size={10} />
                        Risk Sensitivity: {sensitivity}%
                    </div>
                    <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={sensitivity} 
                        onChange={(e) => setSensitivity(Number(e.target.value))}
                        className="w-32 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        title="Adjusting this changes the confidence threshold for blocking and uncertainty."
                    />
                </div>
                
                <div className="text-right">
                    <p className="text-zinc-500 uppercase text-[10px] font-bold">Feedback Loop</p>
                    <p className="font-mono text-emerald-500 text-lg leading-none">{feedbackCount}</p>
                </div>
            </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
            
            {/* Analytics Section */}
            <MetricsPanel logs={logs} />

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 h-[500px]">
                {/* Pending Reviews Feed */}
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-4 text-zinc-400">
                        <AlertTriangle size={16} />
                        <h3 className="text-sm font-semibold uppercase tracking-wider">Review Queue</h3>
                        <span className={`text-xs px-2 rounded-full transition-colors ${pendingReviews.length > 0 ? "bg-amber-500 text-zinc-950 font-bold" : "bg-zinc-800 text-zinc-500"}`}>
                            {pendingReviews.length}
                        </span>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto pr-2 pb-10">
                        {pendingReviews.length === 0 ? (
                            <div className="h-40 flex flex-col items-center justify-center border border-dashed border-zinc-800 rounded-lg text-zinc-600 animate-fade-in">
                                <CheckCircle size={32} className="mb-2 opacity-50" />
                                <p className="text-sm">All systems nominal.</p>
                                <p className="text-xs opacity-50">No anomalies detected.</p>
                            </div>
                        ) : (
                            pendingReviews.map(review => (
                                <FeedbackCard 
                                    key={review.id} 
                                    data={review} 
                                    onFeedback={handleFeedback}
                                />
                            ))
                        )}
                    </div>
                </div>

                {/* Trace Viewer */}
                <div className="flex flex-col h-full">
                     <TraceViewer logs={logs} />
                </div>
            </div>
        </div>
      </div>

    </div>
  );
}

export default App;