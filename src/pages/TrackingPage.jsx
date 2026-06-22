import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios'; // Import standard axios to bypass auth redirect interceptor
import RouteMap from '../components/RouteMap';
import StatusBadge from '../components/StatusBadge';
import { getSocket } from '../utils/socket';

export default function TrackingPage() {
  const { token } = useParams();
  const [delivery, setDelivery] = useState(null);
  const [driverPos, setDriverPos] = useState(null);
  const [depot, setDepot]         = useState({ lat: 11.0168, lng: 76.9558 });
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');

  const load = useCallback(async () => {
    try {
      // Use clean axios instance to fetch public tracking route
      const { data } = await axios.get(`/api/deliveries/track/${token}`);
      setDelivery(data.delivery);
      setDepot(data.depot);
      if (data.driverPos) {
        setDriverPos(data.driverPos);
      }
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch tracking details. Invalid token.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  // Connect to websocket to monitor live driver positions
  useEffect(() => {
    if (!delivery || delivery.status !== 'in_progress') return;

    const socket = getSocket();
    socket.on('driver_location_update', (pos) => {
      if (pos.driverId === delivery.driver_id) {
        setDriverPos(pos);
      }
    });

    socket.on('delivery_status_update', load);

    return () => {
      socket.off('driver_location_update');
      socket.off('delivery_status_update');
    };
  }, [delivery, load]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
        <p className="text-zinc-500 font-bold text-sm">Retrieving your package details…</p>
      </div>
    );
  }

  if (error || !delivery) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
        <div className="card text-center max-w-md w-full">
          <p className="text-4xl mb-3">🔍</p>
          <p className="font-bold text-zinc-100 text-lg">Unable to locate package</p>
          <p className="text-xs text-zinc-500 mt-2">{error || 'Please double-check the URL tracking link or contact support.'}</p>
        </div>
      </div>
    );
  }

  // Stepper helper
  const statuses = ['pending', 'assigned', 'in_progress', 'delivered'];
  const statusLabels = {
    pending: 'Ordered',
    assigned: 'Ready',
    in_progress: 'On the Way',
    delivered: 'Delivered',
    failed: 'Delivery Failed'
  };

  const getStepIndex = (status) => {
    if (status === 'failed') return 2; // Treat as transit stage error
    return statuses.indexOf(status);
  };

  const currentStep = getStepIndex(delivery.status);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-12">
      {/* Top Header branding */}
      <div className="bg-zinc-900 border-b border-zinc-800 py-4 px-6 flex justify-between items-center shadow-md">
        <span className="font-extrabold text-indigo-400 text-lg tracking-tight flex items-center gap-2">
          <span>🚚</span> RouteIQ
        </span>
        <span className="text-xs text-zinc-500 font-semibold uppercase tracking-widest">Live Package Tracking</span>
      </div>

      <div className="max-w-4xl mx-auto px-4 mt-6 space-y-6">
        {/* Progress Tracker Card */}
        <div className="card">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 pb-4 border-b border-zinc-800">
            <div>
              <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Tracking Reference</p>
              <h2 className="text-lg font-extrabold text-zinc-200 mt-0.5">{delivery.title}</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500">Status:</span>
              <StatusBadge status={delivery.status} />
            </div>
          </div>

          {/* Stepper Progress Bar */}
          {delivery.status === 'failed' ? (
            <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-4 text-center">
              <p className="text-rose-400 font-bold text-sm">⚠️ Delivery attempt failed</p>
              <p className="text-xs text-zinc-500 mt-1">Please reach out to support for reschedule details.</p>
            </div>
          ) : (
            <div className="flex items-center justify-between relative mt-2 px-2">
              {/* Stepper connecting line */}
              <div className="absolute left-8 right-8 top-4 h-0.5 bg-zinc-800 -z-0">
                <div 
                  className="h-full bg-indigo-500 transition-all duration-500" 
                  style={{ width: `${(currentStep / (statuses.length - 1)) * 100}%` }}
                />
              </div>

              {statuses.map((step, idx) => (
                <div key={step} className="flex flex-col items-center z-10 relative">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border transition duration-300
                    ${idx <= currentStep 
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-900/30' 
                      : 'bg-zinc-950 text-zinc-600 border-zinc-800'}`}>
                    {idx < currentStep ? '✓' : idx + 1}
                  </div>
                  <span className={`text-[10px] font-bold mt-2 tracking-wide uppercase transition duration-300
                    ${idx <= currentStep ? 'text-indigo-400' : 'text-zinc-600'}`}>
                    {statusLabels[step]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Map & Delivery details grid */}
        <div className="grid md:grid-cols-5 gap-6">
          {/* Map Column */}
          <div className="md:col-span-3 space-y-4">
            <div className="card p-0 overflow-hidden shadow-2xl">
              <RouteMap
                depot={depot}
                stops={[delivery]}
                driverPos={driverPos}
                height="420px"
              />
            </div>
          </div>

          {/* Details Column */}
          <div className="md:col-span-2 space-y-4">
            <div className="card">
              <h3 className="font-bold text-zinc-200 text-xs uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
                Delivery Details
              </h3>
              
              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase">Destination Address</p>
                  <p className="text-zinc-200 mt-1 font-semibold leading-relaxed">{delivery.address}</p>
                </div>

                {delivery.customer_name && (
                  <div>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase">Recipient Name</p>
                    <p className="text-zinc-200 mt-1 font-semibold">{delivery.customer_name}</p>
                  </div>
                )}

                {delivery.driver_name && (
                  <div>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase">Assigned Courier</p>
                    <p className="text-zinc-200 mt-1 font-semibold flex items-center gap-1.5">
                      <span>👤</span> {delivery.driver_name}
                    </p>
                  </div>
                )}

                {delivery.notes && (
                  <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-lg">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase">Courier Notes</p>
                    <p className="text-zinc-300 mt-1 text-xs italic">"{delivery.notes}"</p>
                  </div>
                )}
              </div>
            </div>

            {delivery.status === 'in_progress' && (
              <div className="card bg-indigo-950/20 border-indigo-900/40 text-center py-5">
                <p className="text-xl mb-1">⚡</p>
                <p className="text-sm font-bold text-indigo-400">Your delivery is on the way!</p>
                <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">
                  The driver is moving towards your location. Keep this page open to watch the vehicle update live on the map.
                </p>
              </div>
            )}

            {delivery.status === 'delivered' && (
              <div className="card bg-emerald-950/20 border-emerald-900/40 text-center py-5">
                <p className="text-xl mb-1">🎉</p>
                <p className="text-sm font-bold text-emerald-400">Package Delivered!</p>
                <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">
                  Thank you for using RouteIQ. Your delivery has been marked completed by the driver.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
