import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

export default function Login() {
  const [form, setForm]     = useState({ email: '', password: '' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fill = (email, password) => setForm({ email, password });

  const submit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user',  JSON.stringify(data.user));
      navigate(data.user.role === 'manager' ? '/dashboard' : '/driver');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🚚</div>
          <h1 className="text-3xl font-extrabold text-zinc-100 tracking-tight">RouteIQ</h1>
          <p className="text-zinc-500 text-sm mt-2">Smart Delivery Route Optimizer</p>
        </div>

        {/* Card */}
        <div className="card">
          <h2 className="text-lg font-bold text-zinc-100 mb-5">Sign in to your account</h2>
          {error && <div className="bg-rose-950/40 text-rose-400 border border-rose-900/40 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>}
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">Email Address</label>
              <input className="input" type="email" placeholder="you@example.com"
                value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">Password</label>
              <input className="input" type="password" placeholder="••••••••"
                value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
            </div>
            <button className="btn-primary w-full py-2.5 mt-2 text-sm font-semibold" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in →'}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 border-t border-zinc-800 pt-5">
            <p className="text-xs text-zinc-500 mb-3 font-semibold text-center">Quick Sandbox Access</p>
            <div className="flex gap-3">
              <button onClick={() => fill('admin@demo.com','Admin@123')}
                className="flex-1 text-xs py-2 rounded-lg bg-zinc-800 text-indigo-400 hover:bg-zinc-700/60 border border-zinc-700/60 transition font-bold">
                👨‍💼 Manager Account
              </button>
              <button onClick={() => fill('driver@demo.com','Admin@123')}
                className="flex-1 text-xs py-2 rounded-lg bg-zinc-800 text-emerald-400 hover:bg-zinc-700/60 border border-zinc-700/60 transition font-bold">
                🚗 Driver Account
              </button>
            </div>
            <p className="text-xs text-zinc-600 mt-3 text-center">Demo Password: <code className="bg-zinc-950 px-1.5 py-0.5 rounded text-zinc-400">Admin@123</code></p>
          </div>
        </div>
      </div>
    </div>
  );
}
