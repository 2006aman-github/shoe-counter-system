import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import ClaimPage from './pages/ClaimPage.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import StaffLayout from './components/Layout/StaffLayout.jsx';
import AdminLayout from './components/Layout/AdminLayout.jsx';

import StaffDashboard from './pages/staff/StaffDashboard.jsx';
import Deposit from './pages/staff/Deposit.jsx';
import Scan from './pages/staff/Scan.jsx';
import ActiveBags from './pages/staff/ActiveBags.jsx';

import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import DayManagement from './pages/admin/DayManagement.jsx';
import AuditLogs from './pages/admin/AuditLogs.jsx';
import Search from './pages/admin/Search.jsx';
import Counters from './pages/admin/Counters.jsx';
import StaffManagement from './pages/admin/StaffManagement.jsx';
import Settings from './pages/admin/Settings.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/c/:token" element={<ClaimPage />} />

      <Route
        element={
          <ProtectedRoute>
            <StaffLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<StaffDashboard />} />
        <Route path="/deposit" element={<Deposit />} />
        <Route path="/scan" element={<Scan />} />
        <Route path="/active" element={<ActiveBags />} />
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="day" element={<DayManagement />} />
        <Route path="search" element={<Search />} />
        <Route path="logs" element={<AuditLogs />} />
        <Route path="counters" element={<Counters />} />
        <Route path="staff" element={<StaffManagement />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
