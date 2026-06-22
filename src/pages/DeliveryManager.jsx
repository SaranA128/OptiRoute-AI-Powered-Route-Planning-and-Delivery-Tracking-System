import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import StatusBadge from '../components/StatusBadge';

const EMPTY = { title: '', address: '', customer_name: '', customer_phone: '', notes: '' };

export default function DeliveryManager() {
  const [deliveries, setDeliveries] = useState([]);
  const [form,  setForm]            = useState(EMPTY);
  const [open,  setOpen]            = useState(false);
  const [loading, setLoading]       = useState(false);
  const [search, setSearch]         = useState('');

  const load = () => api.get('/deliveries').then(r => setDeliveries(r.data));
  useEffect(() => { load(); }, []);

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/deliveries', form);
      setForm(EMPTY); setOpen(false);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating delivery');
    } finally { setLoading(false); }
  };

  const remove = async id => {
    if (!confirm('Are you sure you want to delete this delivery?')) return;
    await api.delete(`/deliveries/${id}`);
    load();
  };

  const filtered = deliveries.filter(d =>
    d.title.toLowerCase().includes(search.toLowerCase()) ||
    d.address.toLowerCase().includes(search.toLowerCase()) ||
    (d.customer_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const copyTracking = token => {
    const link = `${window.location.origin}/track/${token}`;
    navigator.clipboard.writeText(link);
    alert('Tracking link copied to clipboard!');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">📦 Deliveries</h1>
          <p className="text-xs text-zinc-500 mt-1">{deliveries.length} orders total</p>
        </div>
        <button className="btn-primary" onClick={() => setOpen(true)}>+ Add Delivery</button>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm">
        <input className="input pl-9" placeholder="Search by order, address or customer…"
          value={search} onChange={e => setSearch(e.target.value)} />
        <span className="absolute left-3 top-2.5 text-zinc-500 text-sm">🔍</span>
      </div>

      {/* Add delivery modal */}
      {open && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800">
              <h2 className="font-bold text-zinc-100">Add New Delivery</h2>
              <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-zinc-300 text-lg transition">✕</button>
            </div>
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">Title / Reference *</label>
                <input className="input" placeholder="e.g. Order #1042" value={form.title}
                  onChange={e => setForm(p => ({...p, title: e.target.value}))} required />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">Delivery Address *</label>
                <input className="input" placeholder="Full address for geocoding" value={form.address}
                  onChange={e => setForm(p => ({...p, address: e.target.value}))} required />
                <p className="text-[10px] text-zinc-500 mt-1">Coordinates will be auto-calculated for optimization</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">Customer Name</label>
                  <input className="input" placeholder="John Doe" value={form.customer_name}
                    onChange={e => setForm(p => ({...p, customer_name: e.target.value}))} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">Customer Phone</label>
                  <input className="input" placeholder="9876543210" value={form.customer_phone}
                    onChange={e => setForm(p => ({...p, customer_phone: e.target.value}))} />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">Delivery Notes</label>
                <textarea className="input resize-none" rows={3} placeholder="Drop off instructions, gate codes etc."
                  value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))} />
              </div>
              <div className="flex gap-3 pt-3 border-t border-zinc-800">
                <button type="submit" className="btn-primary flex-1 py-2" disabled={loading}>
                  {loading ? 'Adding…' : 'Add Delivery'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900/60 text-xs font-semibold text-zinc-400 uppercase tracking-wider border-b border-zinc-800">
              <tr>
                <th className="text-left px-5 py-3.5">Delivery info</th>
                <th className="text-left px-5 py-3.5">Customer info</th>
                <th className="text-left px-5 py-3.5">Assigned Driver</th>
                <th className="text-left px-5 py-3.5">Status</th>
                <th className="text-left px-5 py-3.5">Created Date</th>
                <th className="px-5 py-3.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-zinc-500 font-medium">
                    No deliveries found. Click "+ Add Delivery" to start.
                  </td>
                </tr>
              )}
              {filtered.map(d => (
                <tr key={d.id} className="hover:bg-zinc-800/10 transition duration-150">
                  <td className="px-5 py-4">
                    <p className="font-bold text-zinc-200">{d.title}</p>
                    <p className="text-xs text-zinc-500 mt-1 max-w-[250px] truncate" title={d.address}>{d.address}</p>
                    {d.lat && <p className="text-[10px] text-emerald-500 font-semibold mt-1 flex items-center gap-1"><span>📍</span> Geocoded</p>}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-zinc-300">{d.customer_name || '—'}</p>
                    {d.customer_phone && <p className="text-xs text-zinc-500 mt-0.5">{d.customer_phone}</p>}
                  </td>
                  <td className="px-5 py-4 text-zinc-300 font-medium">{d.driver_name || <span className="text-zinc-600 font-normal">Not assigned</span>}</td>
                  <td className="px-5 py-4"><StatusBadge status={d.status} /></td>
                  <td className="px-5 py-4 text-zinc-500 text-xs">{new Date(d.created_at).toLocaleDateString()}</td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => copyTracking(d.tracking_token)}
                        title="Copy tracking link for customer"
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-indigo-950/40 text-indigo-400 border border-indigo-900/30 hover:bg-indigo-900/40 transition font-bold flex items-center gap-1">
                        <span>🔗</span> Link
                      </button>
                      <button onClick={() => remove(d.id)}
                        title="Delete delivery"
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-rose-950/40 text-rose-400 border border-rose-900/30 hover:bg-rose-900/40 transition font-bold">
                        🗑 Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
