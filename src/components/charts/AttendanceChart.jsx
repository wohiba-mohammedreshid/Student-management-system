import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

function AttendanceChart({ data }) {
  return <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={43} outerRadius={59} paddingAngle={3} stroke="none">{data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value, name) => [`${value} students`, name]} contentStyle={{ border: '1px solid #e9edf4', borderRadius: 9, fontSize: 10 }} /></PieChart></ResponsiveContainer>;
}

export default AttendanceChart;
