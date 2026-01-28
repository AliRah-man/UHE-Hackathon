import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadialBarChart, RadialBar } from 'recharts';
import { ScanResult } from '../types';

interface MetricsPanelProps {
  logs: ScanResult[];
}

const MetricsPanel: React.FC<MetricsPanelProps> = ({ logs }) => {
  // Calculate real-time metrics
  const unsafeCount = logs.filter(l => l.status === "UNSAFE").length;
  const totalCount = logs.length;
  const recallRate = totalCount > 0 ? (unsafeCount / totalCount) * 100 : 100;

  const data = logs.map((log, index) => ({
    name: index.toString(),
    latency: log.latency_ms,
    source: log.judge_source
  }));

  const radialData = [
    {
      name: 'Safety Score',
      uv: recallRate,
      fill: '#10b981',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
      {/* Latency Chart */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-lg">
        <h3 className="text-sm font-semibold text-zinc-400 mb-4 uppercase tracking-wider">Latency Optimization</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="name" hide />
              <YAxis stroke="#52525b" fontSize={10} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#fff' }}
                itemStyle={{ color: '#3b82f6' }}
              />
              <Area type="monotone" dataKey="latency" stroke="#3b82f6" fillOpacity={1} fill="url(#colorLatency)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 text-xs text-zinc-500 text-center">LLM Judge vs. Cache Hits (ms)</div>
      </div>

      {/* Recall/Safety Score */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-lg flex flex-col items-center justify-center relative">
        <h3 className="absolute top-4 left-4 text-sm font-semibold text-zinc-400 uppercase tracking-wider">Safety Recall</h3>
        <div className="h-48 w-full">
           <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="80%" barSize={10} data={radialData} startAngle={90} endAngle={-270}>
              <RadialBar
                background
                dataKey="uv"
              />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-6">
            <span className="text-3xl font-bold text-white">{recallRate.toFixed(1)}%</span>
            <span className="text-xs text-zinc-500">Defect Catch Rate</span>
        </div>
      </div>
    </div>
  );
};

export default MetricsPanel;
