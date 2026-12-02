import React from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

function PerformanceChart({ data, xKey = 'course', variant = 'bar' }) {
  const axis = <><CartesianGrid stroke="#edf1f7" vertical={false} /><XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} /><YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} /><Tooltip formatter={(value) => [`${value}%`, 'Average score']} /></>;
  return <ResponsiveContainer width="100%" height="100%">{variant === 'area' ? <AreaChart data={data} margin={{ top: 12, right: 10, left: -18, bottom: 0 }}><defs><linearGradient id="performanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#586ef0" stopOpacity={0.2} /><stop offset="100%" stopColor="#586ef0" stopOpacity={0.015} /></linearGradient></defs>{axis}<Area type="monotone" dataKey="average" stroke="#586ef0" strokeWidth={2.5} fill="url(#performanceFill)" activeDot={{ r: 5 }} /></AreaChart> : <BarChart data={data} margin={{ top: 10, right: 14, left: -18, bottom: 4 }}>{axis}<Bar dataKey="average" fill="#4f6ff3" radius={[7, 7, 0, 0]} maxBarSize={46} /></BarChart>}</ResponsiveContainer>;
}

export default PerformanceChart;
