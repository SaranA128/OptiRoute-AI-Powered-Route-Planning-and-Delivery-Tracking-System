import axios from 'axios';

// Create the standard API instance
const api = axios.create({ baseURL: '/api' });

// Add request interceptor for Authorization header
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Mock Database Initialisation
const DEPOT = { lat: 11.0168, lng: 76.9558 }; // Coimbatore

const initialDeliveries = [
  {
    id: 1,
    title: 'Order #1042 - Electronics',
    address: 'Gandhipuram, Coimbatore, Tamil Nadu',
    lat: 11.0183,
    lng: 76.9644,
    customer_name: 'Aditya Krishnan',
    customer_phone: '9845123650',
    notes: 'Please ring bell and leave on the shoe rack.',
    status: 'pending',
    tracking_token: 'track-token-1042',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    driver_name: null,
    driver_id: null,
    stop_order: null,
  },
  {
    id: 2,
    title: 'Order #1043 - Groceries',
    address: 'Peelamedu, Coimbatore, Tamil Nadu',
    lat: 11.0264,
    lng: 77.0105,
    customer_name: 'Meera Nair',
    customer_phone: '9003561247',
    notes: 'Call before arriving.',
    status: 'pending',
    tracking_token: 'track-token-1043',
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
    driver_name: null,
    driver_id: null,
    stop_order: null,
  },
  {
    id: 3,
    title: 'Order #1044 - Books',
    address: 'RS Puram, Coimbatore, Tamil Nadu',
    lat: 11.0115,
    lng: 76.9456,
    customer_name: 'Rahul Sharma',
    customer_phone: '7708523614',
    notes: 'Deliver to 2nd floor flat 3B.',
    status: 'pending',
    tracking_token: 'track-token-1044',
    created_at: new Date().toISOString(),
    driver_name: null,
    driver_id: null,
    stop_order: null,
  }
];

const initialDrivers = [
  { id: 101, name: 'Karthik Raja', role: 'driver', email: 'driver@demo.com' },
  { id: 102, name: 'Senthil Kumar', role: 'driver', email: 'senthil@demo.com' }
];

const db = {
  getDeliveries: () => {
    const data = localStorage.getItem('mock_deliveries');
    if (!data) {
      localStorage.setItem('mock_deliveries', JSON.stringify(initialDeliveries));
      return initialDeliveries;
    }
    return JSON.parse(data);
  },
  saveDeliveries: (d) => localStorage.setItem('mock_deliveries', JSON.stringify(d)),
  
  getRoutes: () => JSON.parse(localStorage.getItem('mock_routes') || '[]'),
  saveRoutes: (r) => localStorage.setItem('mock_routes', JSON.stringify(r)),
  
  getDrivers: () => initialDrivers,
  
  getDriverPos: () => JSON.parse(localStorage.getItem('mock_driver_pos') || 'null'),
  saveDriverPos: (pos) => localStorage.setItem('mock_driver_pos', JSON.stringify(pos)),
};

// Global simulated movement tracker
let simulationInterval = null;

const startMovementSimulation = (routeId) => {
  if (simulationInterval) clearInterval(simulationInterval);

  const routes = db.getRoutes();
  const route = routes.find(r => r.id === routeId);
  if (!route) return;

  const deliveries = db.getDeliveries().filter(d => d.driver_id === route.driver_id && ['assigned', 'in_progress'].includes(d.status));
  deliveries.sort((a, b) => (a.stop_order || 0) - (b.stop_order || 0));

  // Construct path coordinates: Depot -> Stop 1 -> Stop 2 -> ... -> Depot
  const path = [DEPOT, ...deliveries.map(d => ({ lat: d.lat, lng: d.lng })), DEPOT];
  let currentSegment = 0;
  let t = 0; // parameter from 0 to 1 for the current segment

  db.saveDriverPos({ lat: DEPOT.lat, lng: DEPOT.lng, routeId });

  simulationInterval = setInterval(() => {
    if (currentSegment >= path.length - 1) {
      clearInterval(simulationInterval);
      return;
    }

    const start = path[currentSegment];
    const end = path[currentSegment + 1];

    t += 0.05; // speed step
    if (t >= 1) {
      t = 0;
      currentSegment++;
      // Arrived at a stop (if it's not the final return to depot)
      if (currentSegment > 0 && currentSegment <= deliveries.length) {
        const stop = deliveries[currentSegment - 1];
        // Automatically trigger live status update on arrival
        const currentDeliveries = db.getDeliveries();
        const updated = currentDeliveries.map(d => {
          if (d.id === stop.id) {
            return { ...d, status: 'in_progress' };
          }
          return d;
        });
        db.saveDeliveries(updated);
        
        // Notify socket listeners of status update
        if (window.__mockSocket) {
          window.__mockSocket.trigger('delivery_status_update');
        }
      }
    }

    const currentPos = {
      lat: start.lat + (end.lat - start.lat) * t,
      lng: start.lng + (end.lng - start.lng) * t,
      routeId,
      driverId: route.driver_id
    };

    db.saveDriverPos(currentPos);

    // Notify socket listeners of driver location update
    if (window.__mockSocket) {
      window.__mockSocket.trigger('driver_location_update', currentPos);
    }
  }, 1000); // Update every 1 second for active testing visual
};

// Intercept Axios requests with local Mock Adapter
api.defaults.adapter = async (config) => {
  const { url, method, data } = config;
  const parsedData = data ? (typeof data === 'string' ? JSON.parse(data) : data) : null;

  // Simulate latency
  await new Promise(resolve => setTimeout(resolve, 300));

  // POST /auth/login
  if (url === '/auth/login' && method === 'post') {
    const { email, password } = parsedData;
    if (password === 'Admin@123') {
      const isManager = email === 'admin@demo.com';
      const user = {
        id: isManager ? 1 : 101,
        name: isManager ? 'System Manager' : 'Karthik Raja',
        email,
        role: isManager ? 'manager' : 'driver',
      };
      return {
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        data: { token: `mock-jwt-token-${user.role}`, user }
      };
    }
    return {
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config,
      data: { message: 'Invalid credentials. Password is Admin@123' }
    };
  }

  // GET /auth/drivers
  if (url === '/auth/drivers' && method === 'get') {
    return {
      status: 200,
      headers: {},
      config,
      data: db.getDrivers()
    };
  }

  // GET /deliveries
  if (url === '/deliveries' && method === 'get') {
    return {
      status: 200,
      headers: {},
      config,
      data: db.getDeliveries()
    };
  }

  // POST /deliveries
  if (url === '/deliveries' && method === 'post') {
    const deliveries = db.getDeliveries();
    const newDelivery = {
      ...parsedData,
      id: Date.now(),
      status: 'pending',
      tracking_token: `track-${Math.random().toString(36).substr(2, 9)}`,
      created_at: new Date().toISOString(),
      driver_name: null,
      driver_id: null,
      stop_order: null,
      // Default mock coordinates for Coimbatore based on text search
      lat: DEPOT.lat + (Math.random() - 0.5) * 0.05,
      lng: DEPOT.lng + (Math.random() - 0.5) * 0.05,
    };
    deliveries.push(newDelivery);
    db.saveDeliveries(deliveries);
    return {
      status: 201,
      headers: {},
      config,
      data: newDelivery
    };
  }

  // DELETE /deliveries/:id
  if (url.startsWith('/deliveries/') && method === 'delete') {
    const id = Number(url.split('/').pop());
    const deliveries = db.getDeliveries().filter(d => d.id !== id);
    db.saveDeliveries(deliveries);
    return {
      status: 200,
      headers: {},
      config,
      data: { success: true }
    };
  }

  // PATCH /deliveries/:id/status
  if (url.match(/^\/deliveries\/\d+\/status$/) && method === 'patch') {
    const id = Number(url.split('/')[2]);
    const { status } = parsedData;
    const deliveries = db.getDeliveries().map(d => {
      if (d.id === id) {
        return { ...d, status };
      }
      return d;
    });
    db.saveDeliveries(deliveries);
    
    if (window.__mockSocket) {
      window.__mockSocket.trigger('delivery_status_update');
    }
    return {
      status: 200,
      headers: {},
      config,
      data: { success: true }
    };
  }

  // POST /deliveries/:id/proof
  if (url.match(/^\/deliveries\/\d+\/proof$/) && method === 'post') {
    const id = Number(url.split('/')[2]);
    // FormData parse
    const note = parsedData?.get ? parsedData.get('note') : '';
    const deliveries = db.getDeliveries().map(d => {
      if (d.id === id) {
        return { ...d, status: 'delivered', notes: note ? `${d.notes || ''} (Proof note: ${note})` : d.notes };
      }
      return d;
    });
    db.saveDeliveries(deliveries);

    if (window.__mockSocket) {
      window.__mockSocket.trigger('delivery_status_update');
    }
    return {
      status: 200,
      headers: {},
      config,
      data: { success: true }
    };
  }

  // GET /deliveries/routes
  if (url === '/deliveries/routes' && method === 'get') {
    return {
      status: 200,
      headers: {},
      config,
      data: db.getRoutes()
    };
  }

  // POST /deliveries/optimize
  if (url === '/deliveries/optimize' && method === 'post') {
    const { deliveryIds, driverId } = parsedData;
    const driver = db.getDrivers().find(dr => dr.id === Number(driverId));
    const allDeliveries = db.getDeliveries();
    
    let stopOrder = 1;
    const updatedDeliveries = allDeliveries.map(d => {
      if (deliveryIds.includes(d.id)) {
        return {
          ...d,
          status: 'assigned',
          driver_id: Number(driverId),
          driver_name: driver?.name || 'Driver',
          stop_order: stopOrder++,
        };
      }
      return d;
    });
    db.saveDeliveries(updatedDeliveries);

    const routes = db.getRoutes();
    const newRoute = {
      id: routes.length + 1001,
      driver_id: Number(driverId),
      driver_name: driver?.name || 'Driver',
      date: new Date().toISOString(),
      total_distance: (10 + Math.random() * 8).toFixed(1), // Mock distance in KM
      status: 'planned',
    };
    routes.push(newRoute);
    db.saveRoutes(routes);

    const orderedStops = updatedDeliveries.filter(d => deliveryIds.includes(d.id));

    return {
      status: 200,
      headers: {},
      config,
      data: {
        routeId: newRoute.id,
        totalDistanceKm: newRoute.total_distance,
        order: orderedStops,
      }
    };
  }

  // GET /deliveries/route/:id
  if (url.startsWith('/deliveries/route/') && method === 'get' && !url.includes('/start')) {
    const routeId = Number(url.split('/').pop());
    const routes = db.getRoutes();
    const route = routes.find(r => r.id === routeId);
    if (!route) {
      return { status: 404, headers: {}, config, data: { message: 'Route not found' } };
    }
    const deliveries = db.getDeliveries().filter(d => d.driver_id === route.driver_id && ['assigned','in_progress','delivered','failed'].includes(d.status));
    deliveries.sort((a, b) => (a.stop_order || 0) - (b.stop_order || 0));

    return {
      status: 200,
      headers: {},
      config,
      data: {
        ...route,
        deliveries
      }
    };
  }

  // PATCH /deliveries/route/:id/start
  if (url.match(/^\/deliveries\/route\/\d+\/start$/) && method === 'patch') {
    const routeId = Number(url.split('/')[3]);
    const routes = db.getRoutes().map(r => {
      if (r.id === routeId) {
        return { ...r, status: 'active' };
      }
      return r;
    });
    db.saveRoutes(routes);

    // Mark all deliveries in this route as in_progress
    const targetRoute = routes.find(r => r.id === routeId);
    const deliveries = db.getDeliveries().map(d => {
      if (d.driver_id === targetRoute.driver_id && d.status === 'assigned') {
        return { ...d, status: 'in_progress' };
      }
      return d;
    });
    db.saveDeliveries(deliveries);

    // Trigger simulation
    startMovementSimulation(routeId);

    if (window.__mockSocket) {
      window.__mockSocket.trigger('delivery_status_update');
    }

    return {
      status: 200,
      headers: {},
      config,
      data: { success: true }
    };
  }

  // GET /deliveries/track/:token (or /track/:token) - Public Endpoint
  if (url.includes('/deliveries/track/') || url.includes('/track/')) {
    const token = url.split('/').pop();
    const delivery = db.getDeliveries().find(d => d.tracking_token === token);
    if (!delivery) {
      return { status: 404, headers: {}, config, data: { message: 'Tracking details not found.' } };
    }
    
    // Find driver position if in progress
    const driverPos = db.getDriverPos();
    
    return {
      status: 200,
      headers: {},
      config,
      data: {
        delivery,
        driverPos: (delivery.status === 'in_progress' && driverPos?.driverId === delivery.driver_id) ? driverPos : null,
        depot: DEPOT
      }
    };
  }

  // GET /analytics/summary
  if (url === '/analytics/summary' && method === 'get') {
    const deliveries = db.getDeliveries();
    const routes = db.getRoutes();
    return {
      status: 200,
      headers: {},
      config,
      data: {
        totalDeliveries: deliveries.length,
        delivered: deliveries.filter(d => d.status === 'delivered').length,
        totalRoutes: routes.length,
        totalKm: routes.reduce((sum, r) => sum + Number(r.total_distance), 0).toFixed(1),
      }
    };
  }

  // GET /analytics/driver-stats
  if (url === '/analytics/driver-stats' && method === 'get') {
    const deliveries = db.getDeliveries();
    const drivers = db.getDrivers();
    const stats = drivers.map(d => {
      const mine = deliveries.filter(dl => dl.driver_id === d.id);
      return {
        id: d.id,
        name: d.name,
        totalAssigned: mine.length,
        delivered: mine.filter(dl => dl.status === 'delivered').length,
        failed: mine.filter(dl => dl.status === 'failed').length,
        avgMinutes: mine.length ? Math.floor(15 + Math.random() * 10) : null
      };
    });
    return {
      status: 200,
      headers: {},
      config,
      data: stats
    };
  }

  // GET /analytics/daily
  if (url === '/analytics/daily' && method === 'get') {
    const daily = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      daily.push({
        date: dateStr,
        total: Math.floor(2 + Math.random() * 5),
        delivered: Math.floor(1 + Math.random() * 4),
      });
    }
    return {
      status: 200,
      headers: {},
      config,
      data: daily
    };
  }

  // Fallback 404
  return {
    status: 404,
    statusText: 'Not Found',
    headers: {},
    config,
    data: { message: `Mock API endpoint ${url} not found` }
  };
};

// Global error handler for 401 handling
api.interceptors.response.use(
  res => res,
  err => {
    // Avoid redirecting public tracking page or mock successes
    if (err.response?.status === 401 && !window.location.pathname.startsWith('/track')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
