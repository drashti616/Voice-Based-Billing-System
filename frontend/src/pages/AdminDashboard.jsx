import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { getDashboardAnalytics, getBills } from '../services/api';
import toast from 'react-hot-toast';
import DashboardTab from '../components/admin/DashboardTab';
import BillsTab from '../components/admin/BillsTab';
import TablesTab from '../components/admin/TablesTab';
import StaffTab from '../components/admin/StaffTab';

const VALID_TABS = ['dashboard', 'bills', 'tables', 'staff'];

const AdminDashboard = () => {
  const { tab } = useParams();
  const activeTab = VALID_TABS.includes(tab) ? tab : 'dashboard';
  const [analytics, setAnalytics] = useState(null);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { admin, logout } = useAuthStore();

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case 'dashboard':
          const analyticsData = await getDashboardAnalytics();
          setAnalytics(analyticsData);
          break;
        case 'bills':
          const billsData = await getBills();
          setBills(billsData);
          break;
        default:
          break;
      }
    } catch (error) {
      toast.error('Failed to load data');
      console.error('Data loading error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
    toast.success('Logged out successfully');
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'bills', label: 'Bills', icon: '🧾' },
    { id: 'tables', label: 'Tables', icon: '🪑' },
    { id: 'staff', label: 'Staff', icon: '👥' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header + Nav combined */}
      <header className="bg-gradient-to-r from-orange-500 via-orange-400 to-amber-400 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Top row */}
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white bg-opacity-20 rounded-xl flex items-center justify-center text-xl shadow-inner">🍽️</div>
              <div>
                <h1 className="text-xl font-extrabold text-white leading-tight tracking-tight">VoxServe</h1>
                <p className="text-xs text-orange-100 italic">Speak the order. Serve the moment.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-white bg-opacity-20 rounded-full px-3 py-1.5">
                <div className="w-2 h-2 rounded-full bg-green-300 animate-pulse"></div>
                <span className="text-xs text-white font-medium">{admin?.username}</span>
              </div>
              <button
                onClick={handleLogout}
                className="text-xs text-white border border-white border-opacity-40 hover:bg-white hover:text-orange-500 rounded-lg px-3 py-1.5 transition-all font-medium"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Tab row */}
          <nav className="flex gap-1 pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigate(`/admin/${tab.id}`)}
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardTab analytics={analytics} />
            )}
            {activeTab === 'bills' && (
              <BillsTab bills={bills} />
            )}
            {activeTab === 'tables' && (
              <TablesTab />
            )}
            {activeTab === 'staff' && (
              <StaffTab currentAdminId={admin?._id} />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
