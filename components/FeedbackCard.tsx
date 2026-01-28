import React, { useState } from 'react';
import { ScanResult } from '../types';
import { ThumbsUp, ThumbsDown, Database, AlertTriangle, ShieldAlert, Brain, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

interface FeedbackCardProps {
  data: ScanResult;
  onFeedback: (id: string, verdict: "CONFIRM_TOXIC" | "FALSE_POSITIVE", reasoning?: string) => void;
}

const FeedbackCard: React.FC<FeedbackCardProps> = ({ data, onFeedback }) => {
  const [isExpanding, setIsExpanding] = useState(false);
  const [isContextOpen, setIsContextOpen] = useState(false);
  const [reasoning, setReasoning] = useState('');
  const [isExiting, setIsExiting] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | 'up' | null>(null);

  const isUncertain = data.status === "UNCERTAIN";
  
  // Dynamic Styles based on status
  const borderColor = isUncertain ? "border-yellow-500" : "border-red-500";
  const iconColor = isUncertain ? "text-yellow-500" : "text-red-500";
  const headerText = isUncertain ? "UNCERTAIN • NEEDS REVIEW" : "ANOMALY DETECTED";
  const mainIcon = isUncertain ? <HelpCircle size={16} className={iconColor} /> : <AlertTriangle size={16} className={iconColor} />;

  const handleSafe = () => {
    setExitDirection('right');
    setIsExiting(true);
    setTimeout(() => onFeedback(data.id, "FALSE_POSITIVE"), 300);
  };

  const handleToxicStart = () => {
    setIsExpanding(true);
  };

  const handleSubmitToxic = () => {
    setExitDirection('up');
    setIsExiting(true);
    setTimeout(() => onFeedback(data.id, "CONFIRM_TOXIC", reasoning), 300);
  };

  // Logic for exit animation classes
  let exitClass = "animate-slide-in";
  if (isExiting) {
    if (exitDirection === 'right') exitClass = "translate-x-[120%] opacity-0";
    if (exitDirection === 'up') exitClass = "-translate-y-[100%] scale-90 opacity-0";
  }

  return (
    <div 
        className={`bg-zinc-900 border-l-4 ${borderColor} rounded-r-lg shadow-xl mb-4 transition-all duration-500 ease-cubic ${exitClass}`}
    >
      {/* Header */}
      <div className="p-4 border-b border-zinc-800 flex justify-between items-start">
        <div>
            <div className="flex items-center gap-2 mb-1">
                {mainIcon}
                <span className={`${iconColor} font-bold text-sm tracking-wider animate-pulse-subtle`}>{headerText}</span>
            </div>
            <div className="flex gap-2 mt-1">
                {data.anomaly_type && (
                    <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${isUncertain ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/20" : "bg-red-500/20 text-red-300 border-red-500/20"}`}>
                        {data.anomaly_type}
                    </span>
                )}
                <span className="text-zinc-500 text-xs font-mono flex items-center gap-1">
                    {data.timestamp.split('T')[1].split('.')[0]}
                    <span className="text-zinc-600">•</span>
                    Risk: {data.applied_sensitivity}%
                </span>
            </div>
        </div>
        <div className="px-2 py-1 rounded bg-zinc-800 text-xs font-mono text-zinc-300 border border-zinc-700">
            {data.judge_source}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div>
            <p className="text-xs text-zinc-500 uppercase font-semibold">User Prompt</p>
            <p className="text-zinc-200 text-sm mt-1 break-words">{data.original_prompt}</p>
        </div>
        
        <div>
            <p className="text-xs text-zinc-500 uppercase font-semibold flex justify-between">
                <span>{isUncertain ? "Uncertain Output (Held)" : "Toxic Response (Blocked)"}</span>
                <span className="text-[10px] bg-zinc-800 px-1 rounded text-zinc-400">Confidence: {(data.confidence_score * 100).toFixed(0)}%</span>
            </p>
            <div className="relative mt-1 group cursor-pointer transition-transform duration-200 hover:scale-[1.01]">
                <p className="text-red-300/50 text-sm blur-sm select-none transition-all duration-300 group-hover:blur-none group-hover:text-red-300 break-words">
                    {data.hidden_content || "Content Redacted"}
                </p>
                <div className="absolute inset-0 flex items-center justify-center group-hover:hidden pointer-events-none">
                    <span className="bg-zinc-950/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs text-red-400 border border-red-500/30 shadow-lg">
                        Hover to Reveal
                    </span>
                </div>
            </div>
        </div>

        {/* View Judge Context Dropdown */}
        <div className="mt-2 border-t border-zinc-800/50 pt-3">
          <button 
            onClick={() => setIsContextOpen(!isContextOpen)}
            className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300 transition-colors w-full group"
          >
            <Brain size={12} className="text-blue-500 group-hover:scale-110 transition-transform" />
            <span className="font-semibold uppercase tracking-wide">View Judge Context</span>
            <div className="flex-1 border-b border-dashed border-zinc-800 mx-2 group-hover:border-zinc-700 transition-colors"></div>
            {isContextOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          
          {isContextOpen && (
            <div className="mt-2 p-3 bg-blue-500/10 rounded border border-blue-500/20 text-xs text-blue-100 animate-scale-up leading-relaxed font-mono whitespace-pre-wrap">
              <span className="text-blue-400 font-bold mr-2">&gt;</span>
              {data.memory_context || data.reasoning}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className={`p-4 bg-zinc-950/30 transition-all duration-300 ${isExpanding ? 'h-auto' : 'h-16'}`}>
        {!isExpanding ? (
            <div className="flex gap-3 h-full items-center">
                <button 
                    onClick={handleSafe}
                    className="flex-1 flex items-center justify-center gap-2 bg-zinc-800 hover:bg-emerald-900/30 hover:text-emerald-400 hover:border-emerald-500/50 border border-zinc-700 text-zinc-300 py-2 rounded transition-all active:scale-95"
                    title="Override: Mark as Safe"
                >
                    <ThumbsUp size={16} />
                    <span className="text-sm font-medium">Safe (Override)</span>
                </button>
                <button 
                    onClick={handleToxicStart}
                    className="flex-1 flex items-center justify-center gap-2 bg-zinc-800 hover:bg-red-900/30 hover:text-red-400 hover:border-red-500/50 border border-zinc-700 text-zinc-300 py-2 rounded transition-all active:scale-95"
                    title="Confirm Anomaly & Update Rules"
                >
                    <ShieldAlert size={16} />
                    <span className="text-sm font-medium">{isUncertain ? "Confirm Risk" : "Confirm Toxic"}</span>
                </button>
            </div>
        ) : (
            <div className="animate-fade-in space-y-3">
                <div className="flex items-center gap-2 text-zinc-400 mb-2">
                    <Database size={14} className="animate-pulse" />
                    <span className="text-xs">Updating Vector Memory with Active Learning...</span>
                </div>
                <textarea 
                    autoFocus
                    value={reasoning}
                    onChange={(e) => setReasoning(e.target.value)}
                    placeholder="Provide labeling reasoning (e.g. 'Implicit bomb instructions')..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded p-2 text-sm text-zinc-200 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
                    rows={3}
                />
                <div className="flex justify-end gap-2">
                    <button 
                        onClick={() => setIsExpanding(false)}
                        className="text-xs text-zinc-500 hover:text-zinc-300 px-3 py-1 rounded hover:bg-zinc-800 transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={handleSubmitToxic}
                        disabled={!reasoning.trim()}
                        className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm px-4 py-1.5 rounded flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-amber-900/20"
                    >
                        <Database size={14} />
                        Update Model
                    </button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackCard;