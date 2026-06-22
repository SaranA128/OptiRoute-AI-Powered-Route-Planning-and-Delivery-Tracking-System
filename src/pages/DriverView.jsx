import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { getSocket } from '../utils/socket';
import StatusBadge from '../components/StatusBadge';

export default function DriverView() {
  const [deliveries, setDeliveries] = useState([]);
  const [route,      setRoute]      = useState(null);
  const [tracking,   setTracking]   = useState(false);
  const [uploading,  setUploading]  = useState(null); // delivery id being uploaded
  const [proofNote,  setProofNote]  = useState('');
  const [proofFile,  setProofFile]  = useState(null);
  const geoRef    = useRef(null);
  const navigate  = useNavigate();
  const user      = JSON.parse(localStorage.getItem('user') || '{}');

  const load = () => {
    api.get('/deliveries').then(r => {
      const mine = r.data.filter(d => ['assigned','in_progress'].includes(d.status));
      setDeliveries(mine);
    });
    api.get('/deliveries/routes').then(r => {
      const active = r.data.find(rt => rt.status === 'active');
      setRoute(active || null);
    });
  };

  useEffect(() => {
    load();
    const socket = getSocket();
    socket.on('delivery_status_update', load);
    return () => socket.off('delivery_status_update');
  }, []);

  // Start sharing GPS location
  const startTracking = () => {
    if (!navigator.geolocation) return alert('Geolocation not supported by browser');
    const socket = getSocket();
    geoRef.current = navigator.geolocation.watchPosition(
      pos => {
        socket.emit('driver_location', {
          driverId: user.id,
          lat:      pos.coords.latitude,
          lng:      pos.coords.longitude,
          routeId:  route?.id,
        });
      },
      err => console.error(err),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    setTracking(true);
  };

  const stopTracking = () => {
    if (geoRef.current !== null) navigator.geolocation.clearWatch(geoRef.current);
    setTracking(false);
  };

  const markStatus = async (id, status) => {
    await api.patch(`/deliveries/${id}/status`, { status });
    load();
  };

  const submitProof = async id => {
    const fd = new FormData();
    if (proofFile) fd.append('image', proofFile);
    fd.append('note', proofNote);
    setUploading(id);
    try {
      await api.post(`/deliveries/${id}/proof`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setUploading(null); setProofNote(''); setProofFile(null);
      load();
    } catch {
      setUploading(null);
      alert('Upload failed');
    }
  };

  const logout = () => { localStorage.clear(); navigate('/login'); };

  const openMaps = (address) => {
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top bar */}
      <div className="bg-zinc-900 border-b border-zinc-800/80 px-4 py-3.5 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <div>
          <p className="font-extrabold text-sm text-indigo-400">🚚 RouteIQ Driver Console</p>
          <p className="text-zinc-400 text-xs mt-0.5">{user.name}</p>
        </div>
        <div className="flex items-center gap-2">
          {tracking
            ? <button onClick={stopTracking} className="text-xs bg-rose-600 hover:bg-rose-500 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow-sm">⏹ Stop GPS</button>
            : <button onClick={startTracking} className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow-sm">📍 Share GPS</button>
          }
          <button onClick={logout} className="text-xs text-zinc-400 hover:text-zinc-200 transition underline ml-2">Logout</button>
        </div>
      </div>

      {tracking && (
        <div className="bg-emerald-950/60 text-emerald-400 text-center text-xs py-2 border-b border-emerald-900/40 font-semibold tracking-wide">
          📡 Live GPS Tracking shared with dispatcher
        </div>
      )}

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Assigned', val: deliveries.length, color: 'indigo' },
            { label: 'Delivered', val: deliveries.filter(d => d.status === 'delivered').length, color: 'green' },
            { label: 'Active Route', val: route ? `#${route.id}` : '—', color: 'purple' },
          ].map(s => (
            <div key={s.label} className="card text-center py-3.5 hover:border-zinc-800 transition">
              <p className="text-xl font-extrabold text-zinc-100">{s.val}</p>
              <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {deliveries.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-4xl mb-3">🎉</p>
            <p className="font-bold text-zinc-200 text-base">No deliveries assigned</p>
            <p className="text-xs text-zinc-500 mt-1.5">You are all caught up! Enjoy your day.</p>
          </div>
        ) : (
          <div className="space-y-3.5">
            <h2 className="font-bold text-zinc-400 text-xs uppercase tracking-wider">Your Active Queue ({deliveries.length})</h2>
            {deliveries.map(d => (
              <div key={d.id} className="card border-l-4 border-l-indigo-500 bg-zinc-900/90 shadow-lg">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-900/50 text-[10px] flex items-center justify-center font-bold flex-shrink-0">
                        {d.stop_order || '?'}
                      </span>
                      <p className="font-bold text-zinc-100 text-sm">{d.title}</p>
                    </div>
                    <p className="text-xs text-zinc-400 mt-2 ml-7" title={d.address}>{d.address}</p>
                    {d.customer_name && <p className="text-xs text-zinc-500 mt-1 ml-7">👤 {d.customer_name} {d.customer_phone && `· ${d.customer_phone}`}</p>}
                    {d.notes && <p className="text-xs text-amber-400 bg-amber-950/40 rounded-lg border border-amber-900/30 px-2.5 py-1.5 mt-2 ml-7">📝 {d.notes}</p>}
                  </div>
                  <StatusBadge status={d.status} />
                </div>

                {/* Action buttons */}
                <div className="flex gap-2 flex-wrap mt-4 ml-7 pt-3 border-t border-zinc-800/60">
                  <button onClick={() => openMaps(d.address)}
                    className="text-xs bg-zinc-800 text-zinc-200 px-3 py-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-700 transition flex items-center gap-1">
                    🗺 Navigate
                  </button>
                  {d.status === 'assigned' && (
                    <button onClick={() => markStatus(d.id, 'in_progress')}
                      className="text-xs bg-purple-950/40 text-purple-400 px-3 py-1.5 rounded-lg border border-purple-900/40 hover:bg-purple-900/40 transition font-bold">
                      ▶ Start Delivery
                    </button>
                  )}
                  {d.status === 'in_progress' && (
                    <>
                      <button onClick={() => markStatus(d.id, 'failed')}
                        className="text-xs bg-rose-950/40 text-rose-400 px-3 py-1.5 rounded-lg border border-rose-900/40 hover:bg-rose-900/40 transition font-bold">
                        ✕ Failed
                      </button>
                      <button onClick={() => setUploading(d.id)}
                        className="text-xs bg-emerald-950/40 text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-900/40 hover:bg-emerald-900/40 transition font-bold">
                        ✓ Mark Delivered
                      </button>
                    </>
                  )}
                </div>

                {/* Proof of delivery panel */}
                {uploading === d.id && (
                  <div className="mt-4 ml-7 border-t border-zinc-800 pt-4 space-y-3">
                    <p className="text-xs font-bold text-zinc-300">📸 Proof of Delivery</p>
                    <input type="file" accept="image/*" capture="environment"
                      className="text-xs w-full bg-zinc-950 text-zinc-400 border border-zinc-800 rounded-lg px-2.5 py-2 cursor-pointer file:bg-zinc-800 file:text-zinc-200 file:border-0 file:rounded file:px-2 file:py-0.5 file:mr-2 file:text-xs"
                      onChange={e => setProofFile(e.target.files[0])} />
                    <input className="input text-xs" placeholder="Add an optional delivery note…" value={proofNote}
                      onChange={e => setProofNote(e.target.value)} />
                    <div className="flex gap-2">
                      <button onClick={() => submitProof(d.id)}
                        className="flex-1 btn-primary text-xs py-2">Submit Proof</button>
                      <button onClick={() => setUploading(null)}
                        className="btn-secondary text-xs py-2">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
