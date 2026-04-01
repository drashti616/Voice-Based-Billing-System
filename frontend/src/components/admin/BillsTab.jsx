import { useState } from 'react';
import { getBills } from '../../services/api';

const BillsTab = ({ bills: initialBills }) => {
  const [bills, setBills] = useState(initialBills);
  const [dateFilter, setDateFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (minutes) => {
    if (minutes < 60) {
      return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const handleDateFilter = async (date) => {
    setDateFilter(date);
    setLoading(true);
    try {
      const filteredBills = await getBills(date);
      setBills(filteredBills);
    } catch (error) {
      console.error('Error filtering bills:', error);
    } finally {
      setLoading(false);
    }
  };

  const displayedBills = searchTerm.trim()
    ? bills.filter(b => {
        const s = searchTerm.toLowerCase();
        return (
          b.customerName?.toLowerCase().includes(s) ||
          b.mobileNumber?.includes(searchTerm.trim())
        );
      })
    : bills;

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b-2 border-orange-100">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Bill History</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {displayedBills.length} record{displayedBills.length !== 1 ? 's' : ''}
            {dateFilter ? ` on ${dateFilter}` : ''}
            {searchTerm ? ` matching "${searchTerm}"` : ''}
          </p>
        </div>
        <span className="text-2xl">🧾</span>
      </div>

      {/* Filter bar */}
      <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold text-orange-500 uppercase tracking-wider">Filter</span>
        <div className="w-px h-5 bg-orange-200"></div>

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Name or mobile..."
            className="pl-8 pr-3 py-1.5 border border-orange-200 bg-white rounded-lg text-sm focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none w-44"
          />
          <svg className="absolute left-2.5 top-2 h-4 w-4 text-orange-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <div className="w-px h-5 bg-orange-200"></div>
        <label className="text-sm text-gray-600">Date:</label>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => handleDateFilter(e.target.value)}
          className="px-3 py-1.5 border border-orange-200 bg-white rounded-lg text-sm focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none"
        />
        {(dateFilter || searchTerm) && (
          <button
            onClick={() => { handleDateFilter(''); setSearchTerm(''); }}
            className="text-xs text-orange-500 hover:text-orange-700 border border-orange-300 rounded-lg px-3 py-1.5 transition-colors"
          >
            ✕ Clear all
          </button>
        )}
      </div>

      {/* Bills Table */}
      <div className="border-2 border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Table</th>
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Customer</th>
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Mobile</th>
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date & Time</th>
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Duration</th>
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Items</th>
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Breakdown</th>
                <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Method</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div>
                  </td>
                </tr>
              ) : displayedBills.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center">
                    <p className="text-gray-400 text-sm">No bills found</p>
                    <p className="text-gray-300 text-xs mt-1">Try a different date or generate some bills</p>
                  </td>
                </tr>
              ) : (
                displayedBills.map((bill, i) => (
                  <tr key={bill._id} className={`hover:bg-orange-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {bill.tableNumbers && bill.tableNumbers.length > 1 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-100 text-purple-700 text-xs font-bold">
                          🔗 {bill.tableNumbers.join('+')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-orange-100 text-orange-600 text-xs font-bold">#{bill.tableNumber}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-sm font-medium text-gray-800">{bill.customerName || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-sm text-gray-600">{bill.mobileNumber || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-gray-500">{formatDate(bill.createdAt)}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="text-xs bg-blue-50 text-blue-600 border border-blue-100 rounded-full px-2 py-0.5">{formatDuration(bill.duration)}</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-600 max-w-[140px]">
                      {bill.items.map((item, idx) => (
                        <div key={idx}>{item.name} × {item.quantity}</div>
                      ))}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="text-sm font-bold text-orange-600">₹{bill.total}</span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-gray-400">₹{bill.subtotal} + ₹{bill.tax}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${
                        bill.paymentMode === 'cash'  ? 'bg-green-100 text-green-700 border border-green-200' :
                        bill.paymentMode === 'card'  ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                                                       'bg-purple-100 text-purple-700 border border-purple-200'
                      }`}>
                        {bill.paymentMode.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default BillsTab;
