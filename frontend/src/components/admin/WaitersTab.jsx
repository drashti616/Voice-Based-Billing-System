import { useState, useEffect, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { getWaiters, createWaiter, deleteWaiter, regenerateWaiterToken } from '../../services/api';
import { socket } from '../../services/socket';
import toast from 'react-hot-toast';

const waiterUrl = (token) => {
  let origin = window.location.origin;
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    origin = 'https://10.253.212.25:5173';
  }
  return `${origin}/waiter?token=${token}`;
};

const WaitersTab = () => {
  const [waiters, setWaiters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [selectedWaiter, setSelectedWaiter] = useState(null);
  const [onlineWaiters, setOnlineWaiters] = useState([]);

  const load = useCallback(async () => {
    try {
      const data = await getWaiters();
      setWaiters(data);
      setSelectedWaiter(prev => prev ?? (data.length > 0 ? data[0] : null));
    } catch {
      toast.error('Failed to load waiters');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();

    // Listen for waiter online/offline updates
    const handleStatus = (list) => {
      setOnlineWaiters([...list]);
    };

    socket.on('waiterStatusUpdate', handleStatus);

    // Ask backend for current status immediately
    socket.emit('getWaiterStatus');

    return () => {
      socket.off('waiterStatusUpdate', handleStatus);
    };
  }, [load]);

  const isOnline = (waiter) =>
    onlineWaiters.some(w => String(w.waiterId) === String(waiter._id));

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    try {
      const waiter = await createWaiter(name.trim());
      toast.success(`${waiter.name} added`);
      setName('');
      setSelectedWaiter(waiter);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add waiter');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (waiter) => {
    if (!confirm(`Remove ${waiter.name}? Their QR code will stop working.`)) return;
    try {
      await deleteWaiter(waiter._id);
      toast.success(`${waiter.name} removed`);
      if (selectedWaiter?._id === waiter._id) setSelectedWaiter(null);
      load();
    } catch {
      toast.error('Failed to remove waiter');
    }
  };

  const handleRegenerate = async (waiter) => {
    if (!confirm(`Regenerate QR for ${waiter.name}? The old QR will stop working.`)) return;
    try {
      const updated = await regenerateWaiterToken(waiter._id);
      toast.success('New QR generated');
      setSelectedWaiter(updated);
      load();
    } catch {
      toast.error('Failed to regenerate');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Waiter Access</h2>
        <p className="text-sm text-gray-400 mt-1">Each waiter gets a unique QR code. When they scan it, their name appears as connected.</p>
        {onlineWaiters.length > 0 && (
          <div className="mt-2 inline-flex items-center gap-2 bg-green-50 border border-green-200 rounded-full px-3 py-1">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-xs font-semibold text-green-700">
              {onlineWaiters.length} waiter{onlineWaiters.length > 1 ? 's' : ''} online now
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left — add + list */}
        <div className="space-y-4">
          {/* Add form */}
          <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex gap-2">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Waiter name e.g. Ravi"
              className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none"
              required
            />
            <button type="submit" disabled={adding}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50">
              {adding ? '...' : '+ Add'}
            </button>
          </form>

          {/* Waiter list */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {loading ? (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div>
              </div>
            ) : waiters.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-8">No waiters added yet</p>
            ) : (
              <div className="divide-y divide-gray-50">
                {waiters.map(w => (
                  <div key={w._id}
                    onClick={() => setSelectedWaiter(w)}
                    className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors
                      ${selectedWaiter?._id === w._id ? 'bg-orange-50 border-l-4 border-orange-400' : 'hover:bg-gray-50'}`}>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold text-sm flex items-center justify-center uppercase">
                          {w.name[0]}
                        </div>
                        {/* Online indicator */}
                        <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${isOnline(w) ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{w.name}</p>
                        <p className={`text-xs font-medium ${isOnline(w) ? 'text-green-600' : 'text-gray-400'}`}>
                          {isOnline(w) ? '● Connected' : '○ Offline'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={e => { e.stopPropagation(); handleDelete(w); }}
                      className="text-xs text-red-400 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors">
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right — QR display */}
        <div className="lg:col-span-2">
          {selectedWaiter ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col items-center gap-5">
              <div className="text-center">
                <p className="text-lg font-bold text-gray-800">{selectedWaiter.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">Scan to open waiter screen as {selectedWaiter.name}</p>
              </div>

              <div className="p-5 bg-orange-50 rounded-2xl border-2 border-orange-100">
                <QRCodeSVG
                  value={waiterUrl(selectedWaiter.token)}
                  size={220}
                  fgColor="#1f2937"
                  bgColor="#fff7ed"
                  level="H"
                />
              </div>

              <p className="text-xs font-mono text-orange-500 break-all text-center px-4">
                {waiterUrl(selectedWaiter.token)}
              </p>

              <div className="flex gap-3 w-full">
                <button
                  onClick={() => navigator.clipboard.writeText(waiterUrl(selectedWaiter.token))}
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors">
                  📋 Copy Link
                </button>
                <button
                  onClick={() => handleRegenerate(selectedWaiter)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold rounded-xl transition-colors">
                  🔄 New QR
                </button>
              </div>

              <div className="w-full bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-600">
                When {selectedWaiter.name} scans this QR, their name will appear as <span className="font-semibold">"{selectedWaiter.name} — Connected"</span> on the waiter screen.
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 flex flex-col items-center justify-center text-center gap-3">
              <p className="text-4xl">👆</p>
              <p className="text-gray-500 text-sm">Add a waiter or select one from the list to see their QR code</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WaitersTab;
