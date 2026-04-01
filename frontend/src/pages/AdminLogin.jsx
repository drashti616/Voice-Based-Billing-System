import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, useManagerStore } from '../stores/authStore';
import { loginStaff } from '../services/api';
import toast from 'react-hot-toast';

const AdminLogin = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { setManager } = useManagerStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await loginStaff(credentials);
      if (response.role === 'admin') {
        setAuth(response.token, response.user);
        navigate('/admin/dashboard', { replace: true });
      } else if (response.role === 'manager') {
        setManager(response.token, response.user);
        navigate('/manager', { replace: true });
      } else {
        toast.error('Unknown role');
      }
    } catch {
      toast.error('Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 flex-col items-center justify-center p-12 text-white">
        <div className="text-center max-w-sm">
          <div className="text-8xl mb-6">�️</div>
          <h1 className="text-5xl font-extrabold mb-3 tracking-tight">VoxServe</h1>
          <p className="text-xl font-light mb-8 text-orange-100">Speak the order. Serve the moment.</p>
          <div className="space-y-4 text-left">
            {[
              { icon: '🎙️', title: 'Voice-Powered Orders', sub: 'Just speak — AI handles the rest' },
              { icon: '⚡', title: 'Real-Time Billing', sub: 'Instant bill generation & tracking' },
              { icon: '📊', title: 'Smart Analytics', sub: 'Revenue trends at a glance' },
              { icon: '🍳', title: 'Kitchen Manager', sub: 'Control menu availability live' },
            ].map(({ icon, title, sub }) => (
              <div key={title} className="flex items-center gap-3 bg-white bg-opacity-20 rounded-xl px-4 py-3">
                <span className="text-2xl">{icon}</span>
                <div>
                  <p className="font-semibold text-sm">{title}</p>
                  <p className="text-xs text-orange-100">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-gray-50 p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="text-5xl mb-2">🍽️</div>
            <h1 className="text-3xl font-bold text-orange-500">VoxServe</h1>
            <p className="text-gray-400 text-sm italic">Where your voice meets seamless service</p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-1">Staff Login</h2>
            <p className="text-gray-400 text-sm mb-8">Sign in as Admin or Kitchen Manager</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                <input
                  type="text"
                  value={credentials.username}
                  onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none bg-gray-50"
                  placeholder="Enter username"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  value={credentials.password}
                  onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none bg-gray-50"
                  placeholder="Enter password"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-400 text-white font-semibold rounded-xl hover:from-orange-600 hover:to-amber-500 transition-all shadow-md disabled:opacity-50"
              >
                {loading ? 'Signing in...' : 'Sign In →'}
              </button>
            </form>

            <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-center text-gray-400">
              <div className="bg-orange-50 rounded-xl p-3">
                <p className="font-semibold text-orange-500 mb-1">Admin</p>
                <p>Full dashboard access</p>
                <p>Bills & analytics</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="font-semibold text-blue-500 mb-1">Manager</p>
                <p>Menu availability</p>
                <p>Mark items sold out</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
