import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import WaiterPage from './pages/WaiterPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import ManagerPage from './pages/ManagerPage';
import { useAuthStore, useManagerStore } from './stores/authStore';

function App() {
  const { token } = useAuthStore();
  const { managerToken } = useManagerStore();

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/waiter" element={<WaiterPage />} />
          <Route path="/login" element={<AdminLogin />} />
          <Route path="/admin" element={token ? <AdminDashboard /> : <Navigate to="/login" replace />} />
          <Route path="/admin/:tab" element={token ? <AdminDashboard /> : <Navigate to="/login" replace />} />
          <Route path="/manager" element={managerToken ? <ManagerPage /> : <Navigate to="/login" replace />} />
        </Routes>
        <Toaster position="top-right" />
      </div>
    </Router>
  );
}

export default App;
