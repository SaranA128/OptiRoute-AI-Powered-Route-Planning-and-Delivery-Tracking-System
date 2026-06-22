import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login          from './pages/Login';
import Dashboard      from './pages/Dashboard';
import DeliveryManager from './pages/DeliveryManager';
import RouteManager   from './pages/RouteManager';
import DriverView     from './pages/DriverView';
import TrackingPage   from './pages/TrackingPage';
import Navbar         from './components/Navbar';

const user     = () => JSON.parse(localStorage.getItem('user') || 'null');
const isAuthed = () => !!localStorage.getItem('token');

const Protected = ({ children, role }) => {
  if (!isAuthed()) return <Navigate to="/login" replace />;
  if (role && user()?.role !== role) return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  return (
    <Routes>
      <Route path="/login"    element={<Login />} />
      <Route path="/track/:token" element={<TrackingPage />} />

      <Route path="/" element={
        <Protected>
          {user()?.role === 'manager' ? <Navigate to="/dashboard" replace /> : <Navigate to="/driver" replace />}
        </Protected>
      } />

      <Route path="/dashboard" element={
        <Protected role="manager">
          <Navbar />
          <Dashboard />
        </Protected>
      } />

      <Route path="/deliveries" element={
        <Protected role="manager">
          <Navbar />
          <DeliveryManager />
        </Protected>
      } />

      <Route path="/routes" element={
        <Protected role="manager">
          <Navbar />
          <RouteManager />
        </Protected>
      } />

      <Route path="/driver" element={
        <Protected role="driver">
          <DriverView />
        </Protected>
      } />
    </Routes>
  );
}
