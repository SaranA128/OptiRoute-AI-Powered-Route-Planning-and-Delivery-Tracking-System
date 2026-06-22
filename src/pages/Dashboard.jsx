import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const COLOR_MAP = {
  indigo: 'bg-indigo-950/40 text-indigo-400 border-indigo-900/40',
  green:  'bg-emerald-950/40 text-emerald-400 border-emerald-900/40',
  purple: 'bg-purple-950/40 text-purple-400 border-purple-900/40',
  amber:  'bg-amber-950/40 text-amber-400 border-amber-900/40',
};

const Stat = ({ icon, label, value, sub, color = 'indigo' }) => {
  const colorClass = COLOR_MAP[color] || COLOR_MAP.indigo;
  return (
    <div className="card flex items-center gap-4 hover:border-zinc-700/80 transition-all duration-300">
      <div className={`w-12 h-12 ${colorClass} border rounded-xl flex items-center justify-center text-xl flex-shrink-0 shadow-inner`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-extrabold text-zinc-100">{value}</p>
        <p className="text-xs font-medium text-zinc-400 mt-0.5">{label}</p>
        {sub && <p className="text-[10px] text-zinc-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
};

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [daily,   setDaily]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/summary'),
      api.get('/analytics/driver-stats'),
      api.get('/analytics/daily'),
    ]).then(([s, d, dl]) => {
      setSummary(s.data);
      setDrivers(d.data);
      setDaily(dl.data.map(r => ({ ...r, date: r.date?.slice(5) })));
    }).catch(err => {
      console.error('Dashboard load error:', err);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-96 text-zinc-500 font-semibold">Loading dashboard metrics…</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">Manager Dashboard</h1>
          <p className="text-xs text-zinc-500 mt-1">Today: {new Date().toDateString()}</p>
        </div>
        <div className="flex gap-3">
          <Link to="/deliveries" className="btn-primary">+ Add Delivery</Link>
          <Link to="/routes"     className="btn-secondary">🗺️ Plan Route</Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon="📦" label="Total Deliveries"  value={summary?.totalDeliveries ?? 0} />
        <Stat icon="✅" label="Delivered Orders"  value={summary?.delivered ?? 0}       color="green" />
        <Stat icon="🗺️" label="Routes Planned"   value={summary?.totalRoutes ?? 0}     color="purple" />
        <Stat icon="📐" label="Total KM Saved"    value={`${summary?.totalKm ?? 0} km`} color="amber" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Daily chart */}
        <div className="card">
          <h2 className="font-bold text-zinc-200 text-sm mb-4">Deliveries Last 14 Days</h2>
          {daily.length === 0
            ? <p className="text-sm text-zinc-500 text-center py-8">No data available yet</p>
            : <ResponsiveContainer width="100%" height={220}>
                <BarChart data={daily} barGap={6}>
                  <XAxis dataKey="date" stroke="#3f3f46" tick={{ fontSize: 11, fill: '#a1a1aa' }} />
                  <YAxis stroke="#3f3f46" tick={{ fontSize: 11, fill: '#a1a1aa' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#f4f4f5' }} />
                  <Bar dataKey="total"     name="Total"     fill="#27272a" stroke="#3f3f46" radius={[4,4,0,0]} />
                  <Bar dataKey="delivered" name="Delivered" fill="#6366f1" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
          }
        </div>

        {/* Driver stats table */}
        <div className="card overflow-hidden">
          <h2 className="font-bold text-zinc-200 text-sm mb-4">Driver Performance</h2>
          {drivers.length === 0
            ? <p className="text-sm text-zinc-500 text-center py-8">No active drivers yet</p>
            : <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs font-semibold text-zinc-500 border-b border-zinc-800">
                      <th className="pb-3">Driver</th>
                      <th className="pb-3 text-center">Assigned</th>
                      <th className="pb-3 text-center">Completed</th>
                      <th className="pb-3 text-center">Failed</th>
                      <th className="pb-3 text-center">Avg Trip (min)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {drivers.map(d => (
                      <tr key={d.id} className="hover:bg-zinc-800/20 transition">
                        <td className="py-2.5 font-semibold text-zinc-300">{d.name}</td>
                        <td className="py-2.5 text-center text-zinc-400">{d.totalAssigned}</td>
                        <td className="py-2.5 text-center text-emerald-400 font-semibold">{d.delivered}</td>
                        <td className="py-2.5 text-center text-rose-500">{d.failed}</td>
                        <td className="py-2.5 text-center text-zinc-500">{d.avgMinutes ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          }
        </div>
      </div>
    </div>
  );
}
