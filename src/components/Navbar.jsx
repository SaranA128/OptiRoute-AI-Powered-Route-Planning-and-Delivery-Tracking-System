import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const NAV = [
  { to: '/dashboard',  label: '📊 Dashboard' },
  { to: '/deliveries', label: '📦 Deliveries' },
  { to: '/routes',     label: '🗺️ Routes' },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate     = useNavigate();
  const user         = JSON.parse(localStorage.getItem('user') || '{}');

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <nav className="bg-zinc-900 border-b border-zinc-800/80 sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
        <div className="flex items-center gap-6">
          <span className="font-bold text-indigo-400 text-lg flex items-center gap-2">
            <span>🚚</span> RouteIQ
          </span>
          <div className="flex gap-2">
            {NAV.map(n => (
              <Link key={n.to} to={n.to}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition
                  ${pathname === n.to 
                    ? 'bg-zinc-800 text-indigo-400 border border-zinc-700/60 shadow-sm' 
                    : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'}`}>
                {n.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium text-zinc-200">{user.name}</span>
            <span className="text-[10px] uppercase tracking-wider bg-indigo-950/60 text-indigo-300 border border-indigo-900/40 px-2 py-0.5 rounded-full font-bold mt-0.5">{user.role}</span>
          </div>
          <button onClick={logout} className="text-sm text-zinc-500 hover:text-zinc-300 transition hover:underline">Logout</button>
        </div>
      </div>
    </nav>
  );
}
