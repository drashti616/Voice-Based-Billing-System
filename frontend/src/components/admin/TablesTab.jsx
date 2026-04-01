import { useState, useEffect } from 'react';
import { getTables } from '../../services/api';
import api from '../../services/api';
import { socket } from '../../services/socket';
import toast from 'react-hot-toast';

const TablesTab = () => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTables();
    setupSocketListeners();
  }, []);

  const loadTables = async () => {
    try {
      const tablesData = await getTables();
      setTables(tablesData);
    } catch (error) {
      toast.error('Failed to load tables');
      console.error('Tables loading error:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupSocketListeners = () => {
    socket.on('tableUpdated', (updatedTable) => {
      setTables(prev => prev.map(table => 
        table.tableNumber === updatedTable.tableNumber ? updatedTable : table
      ));
    });
  };

  const handleResetTable = async (table) => {
    if (window.confirm(`Are you sure you want to reset Table ${table.tableNumber}? This will clear all orders.`)) {
      try {
        await api.put(`/tables/${table._id}/reset`);
        toast.success(`Table ${table.tableNumber} has been reset`);
        loadTables();
      } catch (error) {
        toast.error('Failed to reset table');
        console.error('Table reset error:', error);
      }
    }
  };

  const getTableCardStyle = (status) => {
    switch (status) {
      case 'active':    return 'bg-gradient-to-br from-green-400 to-emerald-600 text-white shadow-green-200';
      case 'completed': return 'bg-gradient-to-br from-orange-400 to-amber-500 text-white shadow-orange-200';
      default:          return 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 shadow-gray-100';
    }
  };

  const getActiveTablesCount = () => tables.filter(t => t.status === 'active').length;
  const getOccupancyRate = () => {
    const active = getActiveTablesCount();
    return Math.round((active / tables.length) * 100);
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
        <p className="mt-2 text-gray-600">Loading tables...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-gray-800">Table Management</h2>
        
        <button
          onClick={loadTables}
          className="text-sm font-semibold px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Tables',    value: tables.length,            icon: '🪑', gradient: 'from-slate-500 to-slate-700' },
          { label: 'Active Tables',   value: getActiveTablesCount(),   icon: '🟢', gradient: 'from-green-400 to-emerald-600' },
          { label: 'Occupancy Rate',  value: `${getOccupancyRate()}%`, icon: '📊', gradient: 'from-orange-400 to-amber-500' },
          { label: 'Total Capacity',  value: tables.reduce((s, t) => s + t.capacity, 0) + ' guests', icon: '👥', gradient: 'from-blue-400 to-blue-600' },
        ].map(({ label, value, icon, gradient }) => (
          <div key={label} className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 bg-gradient-to-br ${gradient}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-white text-opacity-80 uppercase tracking-wider mb-1">{label}</p>
                <p className="text-3xl font-extrabold">{value}</p>
              </div>
              <div className="text-4xl opacity-80">{icon}</div>
            </div>
            <div className="absolute -bottom-4 -right-4 w-24 h-24 rounded-full bg-white opacity-10"></div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map((table) => (
          <div key={table.tableNumber} className={`relative rounded-2xl p-5 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${getTableCardStyle(table.status)}`}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider opacity-70">Table</p>
                <p className="text-4xl font-extrabold leading-tight">{table.tableNumber}</p>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize
                ${table.status === 'active'    ? 'bg-white bg-opacity-30 text-white' :
                  table.status === 'completed' ? 'bg-white bg-opacity-30 text-white' :
                                                 'bg-white text-gray-500'}`}>
                {table.status}
              </span>
            </div>

            <div className="space-y-1 text-sm opacity-90 mb-4">
              <div>👥 {table.capacity} guests</div>
              {table.customerName && <div>🙍 {table.customerName}</div>}
              {table.startTime && <div>🕐 {new Date(table.startTime).toLocaleTimeString()}</div>}
              {table.items?.length > 0 && <div>🍽️ {table.items.length} item{table.items.length > 1 ? 's' : ''}</div>}
              {table.total > 0 && <div className="font-bold text-base">₹{table.total}</div>}
            </div>

            {table.items?.length > 0 && (
              <div className={`mb-3 p-2 rounded-lg text-xs space-y-0.5 ${table.status === 'idle' ? 'bg-gray-50' : 'bg-white bg-opacity-20'}`}>
                {table.items.slice(0, 3).map((item, i) => (
                  <div key={i}>{item.name} × {item.quantity}</div>
                ))}
                {table.items.length > 3 && <div className="opacity-70">+{table.items.length - 3} more</div>}
              </div>
            )}

            {table.status !== 'idle' && (
              <button
                onClick={() => handleResetTable(table)}
                className="w-full text-xs font-semibold py-1.5 rounded-lg bg-white bg-opacity-25 hover:bg-opacity-40 transition-all"
              >
                Reset Table
              </button>
            )}

            {/* decorative circle */}
            <div className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white opacity-10 pointer-events-none"></div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        <div className="flex items-center gap-2 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl px-4 py-2 text-gray-600 font-medium">⬜ Idle — Available</div>
        <div className="flex items-center gap-2 bg-gradient-to-br from-green-400 to-emerald-600 rounded-xl px-4 py-2 text-white font-medium">🟩 Active — Has orders</div>
        <div className="flex items-center gap-2 bg-gradient-to-br from-orange-400 to-amber-500 rounded-xl px-4 py-2 text-white font-medium">🟧 Completed — Bill generated</div>
      </div>
    </div>
  );
};

export default TablesTab;
