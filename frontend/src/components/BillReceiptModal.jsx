const BillReceiptModal = ({ bill, onClose }) => {
  const handlePrint = () => window.print();

  const formatDate = (date) => new Date(date).toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });

  const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  };

  const tableDisplay = bill.tableNumbers?.length > 1
    ? `#${bill.tableNumbers.join(' + #')}`
    : `#${bill.tableNumber}`;

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-5 text-center text-white">
            <h1 className="text-2xl font-extrabold tracking-tight">VoxServe</h1>
            <p className="text-orange-100 text-sm">AI-Powered Restaurant Billing</p>
            <p className="text-orange-100 text-xs mt-1">Thank you for dining with us!</p>
          </div>

          <div className="p-6 space-y-4">
            {/* Bill Details */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
              {[
                { label: 'Bill Number', value: bill.billNumber },
                { label: bill.tableNumbers?.length > 1 ? 'Tables (Merged)' : 'Table', value: tableDisplay },
                bill.customerName && { label: 'Customer', value: bill.customerName },
                bill.mobileNumber && { label: 'Mobile', value: bill.mobileNumber },
                { label: 'Date', value: formatDate(bill.createdAt) },
                { label: 'Duration', value: formatDuration(bill.duration) },
              ].filter(Boolean).map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-medium text-gray-800">{value}</span>
                </div>
              ))}
            </div>

            {/* Items */}
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Order Details</p>
              <div className="space-y-1.5">
                {bill.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-700">{item.name} <span className="text-gray-400">×{item.quantity}</span></span>
                    <span className="font-medium">₹{(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="border-t border-gray-100 pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span><span>₹{Number(bill.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>GST (5%)</span><span>₹{Number(bill.tax).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-orange-600 pt-1 border-t border-gray-100">
                <span>Total</span><span>₹{Number(bill.total).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Payment</span>
                <span className="font-semibold uppercase text-gray-700">{bill.paymentMode}</span>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={handlePrint}
                className="flex-1 bg-gradient-to-r from-orange-500 to-amber-400 text-white font-semibold py-2.5 rounded-xl hover:from-orange-600 hover:to-amber-500 transition-all shadow text-sm"
              >
                🖨️ Print Receipt
              </button>
              <button
                onClick={onClose}
                className="flex-1 border border-gray-200 text-gray-600 font-semibold py-2.5 rounded-xl hover:bg-gray-50 transition-all text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .fixed > div { visibility: visible; position: absolute; left: 0; top: 0; width: 80mm; margin: 0; background: white; }
          .fixed > div button { display: none; }
        }
      `}</style>
    </>
  );
};

export default BillReceiptModal;
