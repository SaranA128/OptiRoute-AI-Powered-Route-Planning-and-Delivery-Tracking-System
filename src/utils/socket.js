import { io } from 'socket.io-client';

class MockSocket {
  listeners = {};

  constructor() {
    console.log('🔌 Mock Socket.io initialized.');
  }

  on(event, cb) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(cb);
  }

  off(event, cb) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(l => l !== cb);
  }

  emit(event, data) {
    console.log(`📡 Mock emit [${event}]:`, data);
    
    // Simulate events from client to server
    if (event === 'driver_location') {
      // In a real environment, this goes to server and broadcasts as driver_location_update
      // In mock, we broadcast directly to any registered listeners in the app
      this.trigger('driver_location_update', {
        lat: data.lat,
        lng: data.lng,
        routeId: data.routeId,
        driverId: data.driverId
      });
    }
  }

  trigger(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(data));
    }
  }

  disconnect() {
    console.log('🔌 Mock Socket.io disconnected.');
    this.listeners = {};
  }
}

let socket = null;

export const getSocket = () => {
  if (!socket) {
    // Attempt real connection but fallback to mock immediately to keep the app working 
    try {
      socket = io('http://localhost:5000', { 
        transports: ['websocket'], 
        autoConnect: false,
        timeout: 1000 
      });
      
      // Override or fallback if connection error occurs
      socket.on('connect_error', () => {
        console.warn('Real server not found. Falling back to Mock Socket.');
        switchToMock();
      });
      
      socket.connect();
    } catch {
      switchToMock();
    }
    
    // Default to mock socket for quick offline-first sandbox usage
    switchToMock();
  }
  return socket;
};

const switchToMock = () => {
  if (!(socket instanceof MockSocket)) {
    if (socket && typeof socket.disconnect === 'function') {
      try { socket.disconnect(); } catch {}
    }
    socket = new MockSocket();
    window.__mockSocket = socket;
  }
};

export const disconnectSocket = () => {
  if (socket) { 
    socket.disconnect(); 
    socket = null; 
    window.__mockSocket = null;
  }
};
