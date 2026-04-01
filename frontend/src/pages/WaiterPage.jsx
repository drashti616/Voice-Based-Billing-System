import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTableStore } from '../stores/tableStore';
import { useMenuStore } from '../stores/menuStore';
import { getMenu, getTables, validateWaiterToken } from '../services/api';
import { socket } from '../services/socket';import toast from 'react-hot-toast';
import VoicePanel from '../components/VoicePanel';
import TableGrid from '../components/TableGrid';
import MenuDisplay from '../components/MenuDisplay';
import BillPanel from '../components/BillPanel';
import BillReceiptModal from '../components/BillReceiptModal';
import { mergeTables, unmergeTables } from '../services/api';

const WaiterPage = () => {
  const [searchParams] = useSearchParams();
  const [waiterName, setWaiterName] = useState(null);
  const [tokenChecked, setTokenChecked] = useState(false);
  const { tables, setTables, selectedTable, setSelectedTable, updateTable } = useTableStore();
  const menuStore = useMenuStore();
  const [showBillModal, setShowBillModal] = useState(false);
  const [currentBill, setCurrentBill] = useState(null);

  const filteredMenu = menuStore.getFilteredMenu();

  useEffect(() => {
    const token = searchParams.get('token');

    // Run token validation AND data fetch in parallel for faster load
    const tokenPromise = token
      ? validateWaiterToken(token)
          .then(res => {
            console.log('Token validation response:', res);
            if (res.valid) {
              setWaiterName(res.waiter.name);
              const emitConnected = () => {
                console.log('Emitting waiterConnected:', res.waiter._id, res.waiter.name);
                socket.emit('waiterConnected', { waiterId: String(res.waiter._id), name: res.waiter.name });
              };
              if (socket.connected) {
                emitConnected();
              } else {
                socket.once('connect', emitConnected);
              }
            }
          })
          .catch((err) => console.error('Token validation error:', err))
      : Promise.resolve();

    const dataPromise = initializeData();

    // Both finish together — whichever is slower sets the cap
    Promise.all([tokenPromise, dataPromise]).finally(() => setTokenChecked(true));

    setupSocketListeners();

    return () => {
      socket.off('tableUpdated');
      socket.off('billGenerated');
      socket.off('voiceResult');
    };
  }, []);

  const initializeData = async () => {
    try {
      const [menuData, tablesData] = await Promise.all([
        getMenu(),
        getTables()
      ]);
      
      menuStore.setMenu(menuData);
      setTables(tablesData);
    } catch (error) {
      toast.error('Failed to load data');
      console.error('Data loading error:', error);
    }
  };

  const setupSocketListeners = () => {
    socket.on('tableUpdated', (updatedTable) => {
      updateTable(updatedTable);
    });

    socket.on('billGenerated', (bill) => {
      setCurrentBill(bill);
      setShowBillModal(true);
      toast.success('Bill generated successfully!');
    });

    socket.on('voiceResult', ({ intent, result, transcript }) => {
      if (result.success) {
        toast.success(`🗣️ ${result.message}`);
        // Automatically switch the UI to look at the table the action just happened on
        if (intent.tableNumber) {
          const target = useTableStore.getState().tables.find(t => t.tableNumber === intent.tableNumber);
          if (target) {
            useTableStore.setState({ selectedTable: target });
          }
        }

        if (intent.action === 'print_bill') {
          setTimeout(() => window.print(), 300);
        }
      } else {
        toast.error(`❌ ${result.message}`);
      }
    });
  };

  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-400 rounded-xl flex items-center justify-center text-white shadow">🍽️</div>
              <div>
                <h1 className="text-lg font-extrabold text-orange-500 leading-tight tracking-tight">VoxServe</h1>
                <p className="text-xs text-gray-400 italic hidden sm:block">Speak the order. Serve the moment.</p>
              </div>
            </div>
            {waiterName && (
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-full px-3 py-1.5">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-xs font-semibold text-green-700">{waiterName} — Connected</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4">
        {/* Slogan Banner */}
        <div className="mb-5 bg-gradient-to-r from-orange-500 via-orange-400 to-amber-400 rounded-2xl px-6 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3 text-white">
            <span className="text-3xl">🎙️</span>
            <div>
              <p className="font-bold text-base">VoxServe — Voice Meets Service</p>
              <p className="text-orange-100 text-xs">AI-powered billing — fast, accurate, hands-free</p>
            </div>
          </div>
          <div className="hidden md:flex gap-5 text-white text-xs text-center">
            <div className="bg-white bg-opacity-20 rounded-xl px-3 py-2"><p className="text-lg">⚡</p><p>Instant</p></div>
            <div className="bg-white bg-opacity-20 rounded-xl px-3 py-2"><p className="text-lg">🎯</p><p>Accurate</p></div>
            <div className="bg-white bg-opacity-20 rounded-xl px-3 py-2"><p className="text-lg">🍛</p><p>40+ Items</p></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left Column - Voice Panel & Tables */}
          <div className="lg:col-span-1 space-y-5">
            <VoicePanel />
            <TableGrid
              tables={tables}
              selectedTable={selectedTable}
              onSelectTable={setSelectedTable}
              onTablesUpdated={initializeData}
            />
          </div>

          {/* Middle Column - Menu */}
          <div className="lg:col-span-1">
            <MenuDisplay
              menu={filteredMenu}
              categories={menuStore.categories}
              selectedCategory={menuStore.selectedCategory}
              onSelectCategory={menuStore.setSelectedCategory}
            />
          </div>

          {/* Right Column - Bill Panel */}
          <div className="lg:col-span-1">
            <BillPanel table={selectedTable} allTables={tables} />
          </div>
        </div>

        {/* Voice Commands Reference */}
        <div className="mt-5 bg-white border-2 border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold mb-3 text-orange-500 flex items-center gap-2">🎙️ Voice Commands</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-orange-50 rounded-xl p-3 space-y-1">
              <p className="font-semibold text-gray-700 mb-1">➕ Add Items</p>
              <p className="text-gray-500 font-mono">"ek butter chicken table 3"</p>
              <p className="text-gray-500 font-mono">"do naan aur ek lassi table 5"</p>
            </div>
            <div className="bg-red-50 rounded-xl p-3 space-y-1">
              <p className="font-semibold text-gray-700 mb-1">➖ Remove Items</p>
              <p className="text-gray-500 font-mono">"remove 1 coke table 4"</p>
            </div>
            <div className="bg-green-50 rounded-xl p-3 space-y-1">
              <p className="font-semibold text-gray-700 mb-1">🪑 Table Actions</p>
              <p className="text-gray-500 font-mono">"generate bill table 4"</p>
              <p className="text-gray-500 font-mono">"clear table 6"</p>
              <p className="text-gray-500 font-mono">"customer name Rahul table 3"</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bill Receipt Modal */}
      {showBillModal && currentBill && (
        <BillReceiptModal 
          bill={currentBill}
          onClose={() => setShowBillModal(false)}
        />
      )}
    </div>
  );
};

export default WaiterPage;
