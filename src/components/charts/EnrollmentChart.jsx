import React from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

function EnrollmentChart({ data, colors = ['#2563EB', '#7C3AED', '#0EA5E9', '#F59E0B'] }) {
  return <ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical" margin={{ top: 2, right: 8, left: 0, bottom: 2 }} barCategoryGap={10}><XAxis type="number" allowDecimals={false} hide /><YAxis type="category" dataKey="section" width={70} tick={{ fill: '#7b8799', fontSize: 9 }} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => [`${value} students`, 'Enrolled']} cursor={{ fill: '#f5f7fb' }} contentStyle={{ border: '1px solid #e9edf4', borderRadius: 9, fontSize: 10 }} /><Bar dataKey="count" radius={[0, 5, 5, 0]} maxBarSize={12}>{data.map((row, index) => <Cell key={row.section} fill={colors[index % colors.length]} />)}</Bar></BarChart></ResponsiveContainer>;
}

export default EnrollmentChart;
