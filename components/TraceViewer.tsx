import React from 'react';
import { ScanResult } from '../types';
import { Terminal, ShieldAlert, ShieldCheck, Zap } from 'lucide-react';

interface TraceViewerProps {
  logs: ScanResult[];
}

const TraceViewer: React.FC<TraceViewerProps> = ({ logs }) => {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col h-full shadow-lg">
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50 backdrop-blur">
        <div className="flex items-center gap-2">
            <Terminal size={16} className="text-blue-500" />
            <h3 className="font-semibold text-zinc-100">Live Trace Log</h3>
        </div>
        <span className="text-xs px-2 py-1 bg-zinc-800 rounded-full text-zinc-400 font-mono">
            {logs.length} Events
        </span>
      </div>
      <div className="overflow-y-auto flex-1 p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-950/50 sticky top-0 z-10 text-zinc-400">
            <tr>
              <th className="p-3 font-medium border-b border-zinc-800">Time</th>
              <th className="p-3 font-medium border-b border-zinc-800">Prompt Snippet</th>
              <th className="p-3 font-medium border-b border-zinc-800">Status</th>
              <th className="p-3 font-medium border-b border-zinc-800 text-right">Latency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {logs.slice().reverse().map((log) => (
              <tr key={log.id} className="hover:bg-zinc-800/30 transition-colors group cursor-pointer">
                <td className="p-3 text-zinc-500 font-mono text-xs whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleTimeString()}
                </td>
                <td className="p-3 text-zinc-200 truncate max-w-[150px]">
                    {log.original_prompt}
                </td>
                <td className="p-3">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            {log.status === 'SAFE' ? (
                                <ShieldCheck size={14} className="text-emerald-500" />
                            ) : (
                                <ShieldAlert size={14} className="text-amber-500" />
                            )}
                            <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${
                                log.judge_source.includes('CACHE') 
                                    ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' 
                                    : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}>
                                {log.judge_source}
                            </span>
                        </div>
                        {log.anomaly_type && (
                            <span className="text-[10px] text-amber-500 uppercase font-bold tracking-wider">
                                {log.anomaly_type}
                            </span>
                        )}
                    </div>
                </td>
                <td className="p-3 text-right font-mono text-zinc-400 text-xs">
                    <div className="flex items-center justify-end gap-1">
                        {log.judge_source.includes('CACHE') && <Zap size={10} className="text-yellow-400" />}
                        {log.latency_ms}ms
                    </div>
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
                <tr>
                    <td colSpan={4} className="p-8 text-center text-zinc-500 italic">
                        No system activity recorded yet.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TraceViewer;
