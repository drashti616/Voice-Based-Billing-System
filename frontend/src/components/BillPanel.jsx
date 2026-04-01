import { useState, useMemo } from 'react';
import api from '../services/api.js';
import toast from 'react-hot-toast';

const BillPanel = ({ table, allTables = [] }) => {
  const [customerNameInput, setCustomerNameInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [showCustomerInput, setShowCustomerInput] = useState(false);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [generating, setGenerating] = useState(false);
  const [clearing, setClearing] = useState(false);

  const mergedTables = useMemo(() => {
    if (!table) return [];
    if (!table.mergeGroupId) return [table];
    return allTables.filter(t => t.mergeGroupId === table.mergeGroupId);
  }, [table, allTables]);

  const isMerged = mergedTables.length > 1;

  const combinedItems = useMemo(() => {
    const map = {};
    for (const t of mergedTables) {
      for (const item of (t.items || [])) {
        if (map[item.name]) map[item.name] = { ...map[item.name], quantity: map[item.name].quantity + item.quantity };
        else map[item.name] = { ...item };
      }
    }
    return Object.values(map);
  }, [mergedTables]);

  const subtotal = combinedItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  const handleSetCustomerName = async () => {
    if (!customerNameInput.trim()) { toast.error('Customer name is required'); return; }
    if (mobileInput && !/^\d{10}$/.test(mobileInput)) { toast.error('Enter a valid 10-digit mobile number'); return; }
    try {
      await api.put(`/tables/${table._id}/customer`, {
        customerName: customerNameInput.trim(),
        mobileNumber: mobileInput.trim()
      });
      setShowCustomerInput(false);
      setCustomerNameInput('');
      setMobileInput('');
      toast.success(`Customer set to "${customerNameInput.trim()}"`);
    } catch {
      toast.error('Failed to set customer details');
    }
  };

  const handleRemoveCustomer = async () => {
    if (!window.confirm('Remove customer details from this table?')) return;
    try {
      await api.put(`/tables/${table._id}/customer`, {
        customerName: '',
        mobileNumber: ''
      });
      setShowCustomerInput(false);
      setCustomerNameInput('');
      setMobileInput('');
      toast.success('Customer details removed');
    } catch {
      toast.error('Failed to remove customer details');
    }
  };

  const handleGenerateBill = async () => {
    if (combinedItems.length === 0) { toast.error('No items to bill'); return; }
    setGenerating(true);
    try {
      await api.post(`/tables/${table._id}/generate-bill`, { paymentMode });
      toast.success('Bill generated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate bill');
    } finally {
      setGenerating(false);
    }
  };

  const handleClearTable = async () => {
    if (!window.confirm('Clear all items from this table?')) return;
    setClearing(true);
    try {
      await api.post(`/tables/${table._id}/clear`);
      toast.success('Table cleared');
    } catch {
      toast.error('Failed to clear table');
    } finally {
      setClearing(false);
    }
  };

  if (!table) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">🧾 Bill</h2>
        <div className="text-center py-10">
          <div className="text-4xl mb-3">🪑</div>
          <p className="text-gray-500 text-sm">Select a table to view bill</p>
        </div>
      </div>
    );
  }

  const headerTitle = isMerged
    ? `🧾 Tables ${mergedTables.map(t => t.tableNumber).sort((a,b)=>a-b).join(' + ')} (Merged)`
    : `🧾 Table ${table.tableNumber} Bill`;

  const primaryCustomer = mergedTables.find(t => t.customerName);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Gradient Header */}
      <div className={`px-5 py-4 ${isMerged ? 'bg-gradient-to-r from-purple-500 to-violet-600' : 'bg-gradient-to-r from-orange-400 to-amber-500'}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-white font-bold text-base leading-tight">{headerTitle}</h2>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white bg-opacity-30 text-white capitalize">
            {isMerged ? '🔗 merged' : table.status}
          </span>
        </div>
        {isMerged && (
          <p className="text-white text-opacity-80 text-xs mt-1">
            Combined bill · {mergedTables.reduce((s, t) => s + t.capacity, 0)} guests
          </p>
        )}
      </div>

      <div className="p-5">
        {/* Customer Section */}
        {primaryCustomer && !showCustomerInput ? (
          <div className="mb-4 bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 rounded-xl p-3">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-orange-400 font-semibold uppercase tracking-wider">Customer</p>
                <p className="font-bold text-gray-800">{primaryCustomer.customerName}</p>
                {primaryCustomer.mobileNumber && <p className="text-xs text-gray-500 mt-0.5">📱 {primaryCustomer.mobileNumber}</p>}
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setShowCustomerInput(true)} className="text-xs text-orange-500 hover:text-orange-700 font-semibold underline">Edit</button>
                <button onClick={handleRemoveCustomer} className="text-xs text-red-500 hover:text-red-700 font-semibold underline">Remove</button>
              </div>
            </div>
          </div>
        ) : showCustomerInput ? (
          <div className="mb-4 bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 rounded-xl p-3 space-y-2">
            <input type="text" value={customerNameInput} onChange={(e) => setCustomerNameInput(e.target.value)}
              placeholder="Customer name..." autoFocus
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none" />
            <input type="tel" value={mobileInput} onChange={(e) => setMobileInput(e.target.value)}
              placeholder="Mobile number (optional)..." maxLength={10}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none" />
            <div className="flex gap-2">
              <button onClick={handleSetCustomerName} className="flex-1 bg-gradient-to-r from-orange-400 to-amber-500 text-white text-sm font-semibold py-2 rounded-lg hover:opacity-90 transition-opacity">Set</button>
              <button onClick={() => { setShowCustomerInput(false); setCustomerNameInput(''); setMobileInput(''); }} className="flex-1 bg-gray-100 text-gray-700 text-sm font-semibold py-2 rounded-lg hover:bg-gray-200 transition-colors">Cancel</button>
            </div>
          </div>
        ) : (
          <div className="mb-4">
            <button onClick={() => setShowCustomerInput(true)} className="w-full border-2 border-dashed border-orange-300 text-orange-500 text-sm font-semibold py-2.5 rounded-xl hover:bg-orange-50 transition-colors">
              + Set Customer Name
            </button>
          </div>
        )}

        {/* Per-table breakdown for merged */}
        {isMerged && (
          <div className="mb-4 space-y-1">
            {mergedTables.map(t => (
              <div key={t.tableNumber} className="flex justify-between items-center text-xs bg-purple-50 border border-purple-100 rounded-lg px-3 py-1.5">
                <span className="font-semibold text-purple-700">Table {t.tableNumber}</span>
                <span className="text-purple-600">{t.items?.length || 0} items · ₹{t.total}</span>
              </div>
            ))}
          </div>
        )}

        {combinedItems.length > 0 ? (
          <>
            {/* Items List */}
            <div className="space-y-1.5 mb-4 max-h-48 overflow-y-auto">
              {combinedItems.map((item, index) => (
                <div key={index} className={`flex justify-between items-center px-3 py-2 rounded-xl text-sm ${index % 2 === 0 ? 'bg-gray-50' : 'bg-white border border-gray-100'}`}>
                  <div>
                    <p className="font-semibold text-gray-800">{item.name}</p>
                    <p className="text-xs text-gray-500">₹{item.price} × {item.quantity}</p>
                  </div>
                  <p className="font-bold text-orange-600">₹{item.price * item.quantity}</p>
                </div>
              ))}
            </div>

            {/* Bill Summary */}
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 rounded-xl p-4 space-y-2 mb-4">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span><span className="font-medium">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>GST (5%)</span><span className="font-medium">₹{tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-orange-600 pt-2 border-t border-gray-300">
                <span>Total</span><span>₹{total.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment Mode */}
            <div className="mb-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Payment Mode</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'cash', label: '💵 Cash' },
                  { id: 'card', label: '💳 Card' },
                  { id: 'upi',  label: '📱 UPI'  },
                ].map(({ id, label }) => (
                  <button
                    key={id}
                    onClick={() => setPaymentMode(id)}
                    className={`py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                      paymentMode === id
                        ? 'border-orange-400 bg-orange-50 text-orange-600'
                        : 'border-gray-200 bg-white text-gray-500 hover:border-orange-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              <button
                onClick={handleGenerateBill}
                disabled={generating}
                className={`w-full text-white font-bold py-2.5 rounded-xl hover:opacity-90 hover:-translate-y-0.5 transition-all shadow-md disabled:opacity-60 ${isMerged ? 'bg-gradient-to-r from-purple-500 to-violet-600 shadow-purple-200' : 'bg-gradient-to-r from-orange-400 to-amber-500 shadow-orange-200'}`}
              >
                {generating ? 'Generating...' : `Generate Bill ${isMerged ? `(${mergedTables.length} Tables)` : ''}`}
              </button>
              <button
                onClick={handleClearTable}
                disabled={clearing}
                className="w-full bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 font-semibold py-2.5 rounded-xl hover:from-gray-200 hover:to-gray-300 transition-all disabled:opacity-60"
              >
                {clearing ? 'Clearing...' : 'Clear Table'}
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-10">
            <div className="text-4xl mb-3">🍽️</div>
            <p className="text-gray-500 text-sm mb-1">No items ordered yet</p>
            <p className="text-xs text-gray-400">Use voice commands to add items</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BillPanel;
