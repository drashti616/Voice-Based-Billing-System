import { useState, useEffect } from 'react';
import { getStaff, createStaff, deleteStaff } from '../../services/api';
import toast from 'react-hot-toast';

const ROLES = ['admin', 'manager'];

const roleBadge = (role) =>
  role === 'admin'
    ? 'bg-purple-100 text-purple-700'
    : 'bg-blue-100 text-blue-700';

const StaffTab = ({ currentAdminId }) => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ username: '', password: '', role: 'manager' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const data = await getStaff();
      setStaff(data);
    } catch {
      toast.error('Failed to load staff');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setSubmitting(true);
    try {
      await createStaff(form);
      toast.success(`${form.role} account created`);
      setForm({ username: '', password: '', role: 'manager' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, username) => {
    if (!confirm(`Delete account "${username}"?`)) return;
    try {
      await deleteStaff(id);
      toast.success('Account deleted');
      load();
    } catch {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Staff Management</h2>
        <p className="text-sm text-gray-400 mt-1">Create and manage admin and manager accounts. Waiters use QR code — no account needed.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create form */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-700 text-sm mb-4">Create New Account</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Username</label>
              <input
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                placeholder="e.g. manager_ravi"
                required
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Min 6 characters"
                  required
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none bg-gray-50 pr-10"
                />
                <button type="button" onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Role</label>
              <div className="flex gap-3">
                {ROLES.map(r => (
                  <button key={r} type="button"
                    onClick={() => setForm(f => ({ ...f, role: r }))}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all capitalize
                      ${form.role === r
                        ? r === 'admin' ? 'border-purple-400 bg-purple-50 text-purple-700' : 'border-blue-400 bg-blue-50 text-blue-700'
                        : 'border-gray-200 text-gray-400 hover:border-gray-300'
                      }`}>
                    {r === 'admin' ? '👑 Admin' : '👨‍🍳 Manager'}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" disabled={submitting}
              className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50">
              {submitting ? 'Creating...' : '+ Create Account'}
            </button>
          </form>

          <div className="mt-4 bg-gray-50 rounded-xl p-3 space-y-1 text-xs text-gray-500">
            <p>👑 <span className="font-medium text-gray-700">Admin</span> — Dashboard, Bills, Tables, Staff</p>
            <p>👨‍🍳 <span className="font-medium text-gray-700">Manager</span> — Menu, Categories, Waiter QR</p>
          </div>
        </div>

        {/* Staff list */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-700 text-sm mb-4">
            Current Staff <span className="text-gray-400 font-normal">({staff.length})</span>
          </h3>
          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div>
            </div>
          ) : staff.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">No staff accounts yet</p>
          ) : (
            <div className="space-y-2">
              {staff.map(member => (
                <div key={member._id}
                  className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold text-sm flex items-center justify-center uppercase">
                      {member.username[0]}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{member.username}</p>
                      <p className="text-xs text-gray-400">{new Date(member.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${roleBadge(member.role)}`}>
                      {member.role}
                    </span>
                    <button
                      onClick={() => handleDelete(member._id, member.username)}
                      className="text-xs text-red-400 hover:text-red-600 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StaffTab;
