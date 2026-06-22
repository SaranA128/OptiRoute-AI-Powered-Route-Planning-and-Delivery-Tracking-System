import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons broken by bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const depotIcon = L.divIcon({
  html: '<div style="background:#6366f1;width:18px;height:18px;border-radius:50%;border:3px solid #18181b;box-shadow:0 0 10px rgba(99,102,241,0.6)"></div>',
  className: '', iconAnchor: [9, 9],
});

const driverIcon = L.divIcon({
  html: '<div style="background:#10b981;width:24px;height:24px;border-radius:50%;border:3px solid #18181b;box-shadow:0 0 10px rgba(16,185,129,0.6);display:flex;align-items:center;justify-content:center;font-size:12px">🚚</div>',
  className: '', iconAnchor: [12, 12],
});

/**
 * Props:
 *  depot       – { lat, lng }
 *  stops       – [{ id, lat, lng, title, status, stop_order }]
 *  driverPos   – { lat, lng } | null
 *  height      – string (default '400px')
 */
export default function RouteMap({ depot, stops = [], driverPos = null, height = '400px' }) {
  const mapRef     = useRef(null);
  const mapObj     = useRef(null);
  const layersRef  = useRef([]);

  const clearLayers = () => {
    layersRef.current.forEach(l => mapObj.current?.removeLayer(l));
    layersRef.current = [];
  };
  const addLayer = l => { layersRef.current.push(l); l.addTo(mapObj.current); };

  // Initialise map once
  useEffect(() => {
    if (mapObj.current) return;
    mapObj.current = L.map(mapRef.current, { zoomControl: true }).setView(
      [depot?.lat || 11.0168, depot?.lng || 76.9558], 12
    );
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
    }).addTo(mapObj.current);
    
    return () => { mapObj.current?.remove(); mapObj.current = null; };
  }, []);

  // Re-draw markers + polyline whenever data changes
  useEffect(() => {
    if (!mapObj.current) return;
    clearLayers();

    // Depot marker
    if (depot?.lat) {
      addLayer(L.marker([depot.lat, depot.lng], { icon: depotIcon })
        .bindPopup('<b style="color:#000">🏠 Depot / Warehouse</b>'));
    }

    // Stop markers + route polyline
    const latlngs = depot?.lat ? [[depot.lat, depot.lng]] : [];

    stops.forEach(s => {
      if (!s.lat || !s.lng) return;
      latlngs.push([s.lat, s.lng]);
      
      // Stop colors
      const color = s.status === 'delivered' ? '#10b981' : s.status === 'in_progress' ? '#a78bfa' : '#f59e0b';
      
      const customStopIcon = L.divIcon({
        html: `<div style="background:${color};color:#18181b;width:24px;height:24px;border-radius:50%;border:2px solid #18181b;box-shadow:0 2px 6px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold">${s.stop_order || '?'}</div>`,
        className: '', iconAnchor: [12, 12],
      });

      addLayer(L.marker([s.lat, s.lng], { icon: customStopIcon })
        .bindPopup(`<div style="color:#000"><b>#${s.stop_order || '?'} ${s.title}</b><br>${s.address || ''}<br>Status: <span style="font-weight:bold;text-transform:capitalize">${s.status}</span></div>`));
    });

    // Polyline
    if (latlngs.length > 1) {
      // Connect back to depot if active route is completed
      addLayer(L.polyline(latlngs, { color: '#818cf8', weight: 4, dashArray: '6 6', opacity: 0.85 }));
      mapObj.current.fitBounds(L.latLngBounds(latlngs), { padding: [40, 40] });
    }

    // Driver position
    if (driverPos?.lat) {
      addLayer(L.marker([driverPos.lat, driverPos.lng], { icon: driverIcon })
        .bindPopup('<b style="color:#000">🚚 Driver (Live GPS)</b>'));
    }
  }, [depot, stops, driverPos]);

  return <div ref={mapRef} style={{ height, width: '100%', borderRadius: '0.75rem' }} className="border border-zinc-800 shadow-inner" />;
}
