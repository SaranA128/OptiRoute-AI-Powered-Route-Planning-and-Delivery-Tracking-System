import React, { useEffect, useState, useCallback } from 'react';
import api from '../utils/api';
import { getSocket } from '../utils/socket';
import RouteMap from '../components/RouteMap';
import StatusBadge from '../components/StatusBadge';

export default function RouteManager() {
  const [deliveries,    setDeliveries]    = useState([]);
  const [drivers,       setDrivers]       = useState([]);
  const [routes,        setRoutes]        = useState([]);
  const [selectedIds,   setSelectedIds]   = useState([]);
  const [driverId,      setDriverId]      = useState('');
  const [optimizing,    setOptimizing]    = useState(false);
  const [result,        setResult]        = useState(null);  // { routeId, order, totalDistanceKm }
  const [activeRoute,   setActiveRoute]   = useState(null);  // full route detail
  const [driverPos,     setDriverPos]     = useState(null);
  const [tab,           setTab]           = useState('plan'); // plan | history

  const depot = { lat: 11.0168, lng: 76.9558 }; // Coimbatore

  const loadAll = useCallback(() => {
    api.get('/deliveries').then(r => setDeliveries(r.data.filter(d => d.status === 'pending')));
    api.get('/auth/drivers').then(r => setDrivers(r.data));
    api.get('/deliveries/routes').then(r => setRoutes(r.data));
  }, []);

  useEffect(() => {
    loadAll();
    const socket = getSocket();
    socket.on('driver_location_update', ({ lat, lng }) => setDriverPos({ lat, lng }));
    socket.on('delivery_status_update', loadAll);
    return () => { 
      socket.off('driver_location_update'); 
      socket.off('delivery_status_update'); 
    };
  }, [loadAll]);

  const toggleSelect = id =>
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const optimize = async () => {
    if (!selectedIds.length || !driverId) return alert('Select deliveries and a driver');
    setOptimizing(true);
    try {
      const { data } = await api.post('/deliveries/optimize', {
        deliveryIds: selectedIds, driverId: Number(driverId),
        depotLat: depot.lat, depotLng: depot.lng,
        date: new Date().toISOString().split('T')[0],
      });
      setResult(data);
      loadAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Optimization failed');
    } finally { setOptimizing(false); }
  };

  const viewRoute = async id => {
    const { data } = await api.get(`/deliveries/route/${id}`);
    setActiveRoute(data);
    setTab('plan');
  };

  const startRoute = async id => {
    await api.patch(`/deliveries/route/${id}/start`);
    viewRoute(id);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">🗺️ Route Planner</h1>
        <div className="flex bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl gap-1">
          <button onClick={() => setTab('plan')}    
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition
              ${tab==='plan' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30' 
                : 'text-zinc-400 hover:text-zinc-200'}`}>
            Plan Route
          </button>
          <button onClick={() => setTab('history')} 
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition
              ${tab==='history' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30' 
                : 'text-zinc-400 hover:text-zinc-200'}`}>
            Route History
          </button>
        </div>
      </div>

      {tab === 'plan' && (
        <div className="grid lg:grid-cols-5 gap-6">
          {/* Left: select deliveries */}
          <div className="lg:col-span-2 space-y-5">
            <div className="card">
              <h2 className="font-bold text-zinc-200 text-sm mb-3">1. Select pending deliveries</h2>
              {deliveries.length === 0
                ? <p className="text-sm text-zinc-500 py-4">No pending deliveries. Add some first in the Deliveries tab.</p>
                : <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {deliveries.map(d => (
                      <label key={d.id} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200
                        ${selectedIds.includes(d.id) 
                          ? 'border-indigo-500 bg-indigo-950/20 text-zinc-100 shadow-inner' 
                          : 'border-zinc-800 hover:bg-zinc-800/30 text-zinc-400 hover:text-zinc-200'}`}>
                        <input type="checkbox" className="mt-0.5 accent-indigo-500 h-4 w-4 rounded border-zinc-700 bg-zinc-900"
                          checked={selectedIds.includes(d.id)}
                          onChange={() => toggleSelect(d.id)} />
                        <div className="min-w-0">
                          <p className="font-semibold text-sm">{d.title}</p>
                          <p className="text-xs text-zinc-500 truncate mt-0.5">{d.address}</p>
                          {!d.lat && <p className="text-xs text-amber-500 font-semibold mt-1">⚠ Not geocoded</p>}
                        </div>
                      </label>
                    ))}
                  </div>
              }
            </div>

            <div className="card">
              <h2 className="font-bold text-zinc-200 text-sm mb-3">2. Assign driver</h2>
              <select className="input cursor-pointer" value={driverId} onChange={e => setDriverId(e.target.value)}>
                <option value="">Select driver…</option>
                {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>

            <button className="btn-primary w-full py-3 text-sm font-semibold" onClick={optimize} disabled={optimizing || !selectedIds.length || !driverId}>
              {optimizing ? '⚙️ Optimizing route…' : `⚡ Optimize ${selectedIds.length} stops`}
            </button>

            {result && (
              <div className="card bg-emerald-950/30 border-emerald-900/50 text-emerald-300">
                <p className="font-bold text-emerald-400 mb-1 flex items-center gap-1.5">
                  <span>✅</span> Route optimized successfully!
                </p>
                <p className="text-xs text-emerald-400/80 mt-1">Estimated distance: <strong className="text-emerald-300">{result.totalDistanceKm} km</strong></p>
                <p className="text-xs text-emerald-400/80 mt-0.5">{result.order.length} stops arranged in optimal sequence.</p>
                <button className="btn-primary mt-4 w-full bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20 py-2 text-xs" onClick={() => viewRoute(result.routeId)}>
                  View route on map →
                </button>
              </div>
            )}
          </div>

          {/* Right: map */}
          <div className="lg:col-span-3 space-y-4">
            <div className="card p-0 overflow-hidden">
              <RouteMap
                depot={depot}
                stops={activeRoute?.deliveries || result?.order || []}
                driverPos={driverPos}
                height="500px"
              />
            </div>
            {activeRoute && (
              <div className="card">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800">
                  <h3 className="font-bold text-zinc-200 text-sm">
                    Route #{activeRoute.id} — {activeRoute.driver_name}
                  </h3>
                  <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border
                    ${activeRoute.status==='active' ? 'bg-purple-950/40 text-purple-400 border-purple-900/40' :
                      activeRoute.status==='completed' ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/40' : 'bg-sky-950/40 text-sky-400 border-sky-900/40'}`}>
                    {activeRoute.status}
                  </span>
                </div>
                {activeRoute.status === 'planned' && (
                  <button className="btn-primary mb-4 w-full bg-indigo-600 hover:bg-indigo-500 py-2.5" onClick={() => startRoute(activeRoute.id)}>
                    ▶ Start Route Simulation
                  </button>
                )}
                <div className="space-y-2">
                  {activeRoute.deliveries.map(d => (
                    <div key={d.id} className="flex items-center gap-3 p-3 rounded-xl bg-zinc-950/60 border border-zinc-900">
                      <span className="w-6 h-6 rounded-full bg-indigo-600/30 text-indigo-300 text-xs flex items-center justify-center font-bold flex-shrink-0 border border-indigo-500/30">
                        {d.stop_order}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-zinc-200">{d.title}</p>
                        <p className="text-xs text-zinc-500 truncate mt-0.5">{d.address}</p>
                      </div>
                      <StatusBadge status={d.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-900/60 text-xs font-semibold text-zinc-400 uppercase tracking-wider border-b border-zinc-800">
                <tr>
                  <th className="text-left px-5 py-3.5">Route ID</th>
                  <th className="text-left px-5 py-3.5">Assigned Driver</th>
                  <th className="text-left px-5 py-3.5">Date</th>
                  <th className="text-left px-5 py-3.5">Total Distance</th>
                  <th className="text-left px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {routes.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-zinc-500 font-medium">
                      No routes created yet.
                    </td>
                  </tr>
                )}
                {routes.map(r => (
                  <tr key={r.id} className="hover:bg-zinc-800/10 transition duration-150">
                    <td className="px-5 py-4 font-bold text-zinc-200">Route #{r.id}</td>
                    <td className="px-5 py-4 text-zinc-300 font-semibold">{r.driver_name}</td>
                    <td className="px-5 py-4 text-zinc-500 text-xs">{new Date(r.date).toLocaleDateString()}</td>
                    <td className="px-5 py-4 text-zinc-300">{r.total_distance} km</td>
                    <td className="px-5 py-4">
                      <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border
                        ${r.status==='active' ? 'bg-purple-950/40 text-purple-400 border-purple-900/40' :
                          r.status==='completed' ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/40' : 'bg-sky-950/40 text-sky-400 border-sky-900/40'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button onClick={() => { viewRoute(r.id); setTab('plan'); }}
                        className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline transition font-bold">
                        View Details →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
