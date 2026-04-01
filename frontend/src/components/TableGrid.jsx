import { useState } from 'react';
import { mergeTables, unmergeTables } from '../services/api';
import toast from 'react-hot-toast';

const TableGrid = ({ tables, selectedTable, onSelectTable, onTablesUpdated }) => {
  const [mergeMode, setMergeMode] = useState(false);
  const [selectedForMerge, setSelectedForMerge] = useState([]);

  const getCardStyle = (status, isMerged) => {
    if (isMerged) return 'bg-gradient-to-br from-purple-400 to-violet-600 text-white shadow-purple-200';
    switch (status) {
      case 'active':    return 'bg-gradient-to-br from-green-400 to-emerald-600 text-white shadow-green-200';
      case 'completed': return 'bg-gradient-to-br from-orange-400 to-amber-500 text-white shadow-orange-200';
      default:          return 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 shadow-gray-100';
    }
  };

  const getStatusBadge = (status, isMerged) => {
    if (isMerged) return 'bg-white bg-opacity-30 text-white';
    switch (status) {
      case 'active':    return 'bg-white bg-opacity-30 text-white';
      case 'completed': return 'bg-white bg-opacity-30 text-white';
      default:          return 'bg-white text-gray-500';
    }
  };

  const toggleMergeSelect = (table) => {
    if (table.status !== 'idle') {
      toast.error(`Table ${table.tableNumber} must be idle to merge`);
      return;
    }
    setSelectedForMerge(prev =>
      prev.includes(table._id)
        ? prev.filter(id => id !== table._id)
        : [...prev, table._id]
    );
  };

  const handleMerge = async () => {
    if (selectedForMerge.length < 2) {
      toast.error('Select at least 2 tables to merge');
      return;
    }
    try {
      await mergeTables(selectedForMerge);
      toast.success('Tables merged successfully');
      setMergeMode(false);
      setSelectedForMerge([]);
      onTablesUpdated?.();
    } catch {
      toast.error('Failed to merge tables');
    }
  };

  const handleUnmerge = async (groupId) => {
    try {
      await unmergeTables(groupId);
      toast.success('Tables unmerged');
      onTablesUpdated?.();
    } catch {
      toast.error('Failed to unmerge tables');
    }
  };

  const handleCardClick = (table) => {
    if (mergeMode) {
      toggleMergeSelect(table);
    } else {
      onSelectTable(table);
    }
  };

  // Group merged tables for display
  const mergeGroups = {};
  tables.forEach(t => {
    if (t.mergeGroupId) {
      if (!mergeGroups[t.mergeGroupId]) mergeGroups[t.mergeGroupId] = [];
      mergeGroups[t.mergeGroupId].push(t.tableNumber);
    }
  });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">🪑 Tables</h2>
        {mergeMode ? (
          <div className="flex gap-2">
            <button
              onClick={handleMerge}
              disabled={selectedForMerge.length < 2}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-violet-600 text-white disabled:opacity-40 hover:opacity-90 transition-opacity"
            >
              🔗 Merge ({selectedForMerge.length})
            </button>
            <button
              onClick={() => { setMergeMode(false); setSelectedForMerge([]); }}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setMergeMode(true)}
            className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-violet-600 text-white hover:opacity-90 transition-opacity"
          >
            🔗 Merge Tables
          </button>
        )}
      </div>

      {mergeMode && (
        <div className="mb-3 bg-purple-50 border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-700 font-medium">
          Tap tables to select them for merging
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {tables.map((table) => {
          const isMerged = !!table.mergeGroupId;
          const isSelectedForMerge = selectedForMerge.includes(table._id);
          const groupTableNums = isMerged ? mergeGroups[table.mergeGroupId] : [];

          return (
            <div
              key={table.tableNumber}
              onClick={() => handleCardClick(table)}
              className={`
                relative rounded-2xl p-4 cursor-pointer shadow-md
                hover:shadow-xl hover:-translate-y-1 transition-all duration-300
                ${getCardStyle(table.status, isMerged)}
                ${mergeMode && table.status !== 'idle' ? 'opacity-40 cursor-not-allowed' : ''}
                ${!mergeMode && selectedTable?.tableNumber === table.tableNumber ? 'ring-2 ring-offset-2 ring-orange-400' : ''}
                ${mergeMode && isSelectedForMerge ? 'ring-2 ring-offset-2 ring-purple-400 scale-95' : ''}
              `}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-70">Table</p>
                  <p className="text-3xl font-extrabold leading-tight">{table.tableNumber}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {isMerged ? (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white bg-opacity-30 text-white">
                      🔗 Merged
                    </span>
                  ) : (
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${getStatusBadge(table.status, false)}`}>
                      {table.status}
                    </span>
                  )}
                  {mergeMode && isSelectedForMerge && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white text-purple-600">✓</span>
                  )}
                </div>
              </div>

              <div className="text-xs opacity-80 space-y-0.5">
                <div>👥 {table.capacity} guests</div>
                {table.customerName && <div>🙍 {table.customerName}</div>}
                {isMerged && groupTableNums.length > 1 && (
                  <div className="font-semibold">Tables: {groupTableNums.join(', ')}</div>
                )}
                {table.items?.length > 0 && (
                  <div className="font-semibold text-sm mt-1">
                    🍽️ {table.items.length} item{table.items.length > 1 ? 's' : ''} · ₹{table.total}
                  </div>
                )}
              </div>

              {/* Unmerge button */}
              {isMerged && !mergeMode && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleUnmerge(table.mergeGroupId); }}
                  className="mt-2 w-full text-xs font-semibold py-1 rounded-lg bg-white bg-opacity-25 hover:bg-opacity-40 transition-all"
                >
                  ✂️ Unmerge
                </button>
              )}

              <div className="absolute -bottom-3 -right-3 w-16 h-16 rounded-full bg-white opacity-10 pointer-events-none"></div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-2 text-xs">
        <div className="flex items-center gap-1.5 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl px-3 py-1.5 text-gray-600 font-medium">⬜ Idle</div>
        <div className="flex items-center gap-1.5 bg-gradient-to-br from-green-400 to-emerald-600 rounded-xl px-3 py-1.5 text-white font-medium">🟩 Active</div>
        <div className="flex items-center gap-1.5 bg-gradient-to-br from-orange-400 to-amber-500 rounded-xl px-3 py-1.5 text-white font-medium">🟧 Completed</div>
        <div className="flex items-center gap-1.5 bg-gradient-to-br from-purple-400 to-violet-600 rounded-xl px-3 py-1.5 text-white font-medium">🔗 Merged</div>
      </div>
    </div>
  );
};

export default TableGrid;
