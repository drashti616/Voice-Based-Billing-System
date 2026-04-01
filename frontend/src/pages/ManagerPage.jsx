import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdminMenu } from '../services/api';
import MenuTab from '../components/admin/MenuTab';
import WaitersTab from '../components/admin/WaitersTab';
import CategoriesTab from '../components/admin/CategoriesTab';
import toast from 'react-hot-toast';
import { useManagerStore } from '../stores/authStore';

const ManagerPage = () => {
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('menu');
  const navigate = useNavigate();
  const { managerUser, managerToken, logoutManager } = useManagerStore();

  useEffect(() => {
    if (!managerToken) {
      navigate('/login', { replace: true });
      return;
    }
    loadMenu();
  }, []);

  const loadMenu = async () => {
    try {
      const data = await getAdminMenu();
      setMenu(data);
    } catch {
      toast.error('Failed to load menu');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logoutManager();
    navigate('/login', { replace: true });
  };

  const tabs = [
    { id: 'menu', label: 'Menu', icon: '🍽️' },
    { id: 'categories', label: 'Categories', icon: '🏷️' },
    { id: 'waiters', label: 'Waiters', icon: '📱' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-orange-500 via-orange-400 to-amber-400 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white bg-opacity-20 rounded-xl flex items-center justify-center text-xl">🍽️</div>
              <div>
                <h1 className="text-lg font-extrabold text-white leading-tight">VoxServe</h1>
                <p className="text-xs text-orange-100 italic">Kitchen Manager</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-white bg-opacity-20 rounded-full px-3 py-1.5">
                <div className="w-2 h-2 rounded-full bg-green-300 animate-pulse"></div>
                <span className="text-xs text-white font-medium">{managerUser?.username}</span>
              </div>
              <button
                onClick={handleLogout}
                className="text-xs text-white border border-white border-opacity-40 hover:bg-white hover:text-orange-500 rounded-lg px-3 py-1.5 transition-all font-medium"
              >
                Logout
              </button>
            </div>
          </div>

          <nav className="flex gap-1 pb-0">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-t-xl transition-all
                  ${activeTab === tab.id
                    ? 'bg-white text-orange-500 shadow-sm'
                    : 'text-white hover:bg-white hover:bg-opacity-20'
                  }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'menu' && (
          loading ? (
            <div className="text-center py-16">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              <p className="mt-2 text-gray-500 text-sm">Loading menu...</p>
            </div>
          ) : (
            <MenuTab
              menu={menu}
              onMenuUpdate={loadMenu}
              onLocalUpdate={(id, patch) =>
                setMenu(prev => prev.map(item => item._id === id ? { ...item, ...patch } : item))
              }
            />
          )
        )}
        {activeTab === 'categories' && <CategoriesTab />}
        {activeTab === 'waiters' && <WaitersTab />}
      </main>
    </div>
  );
};

export default ManagerPage;
