import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminCreate from './pages/AdminCreate.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import Bookmarks from './pages/Bookmarks.jsx';
import BudgetPlanner from './pages/BudgetPlanner.jsx';
import CreateTrip from './pages/CreateTrip.jsx';
import Dashboard from './pages/Dashboard.jsx';
import DestinationDetail from './pages/DestinationDetail.jsx';
import Destinations from './pages/Destinations.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Login from './pages/Login.jsx';
import JoinTrip from './pages/JoinTrip.jsx';
import MyTrips from './pages/MyTrips.jsx';
import Planner from './pages/Planner.jsx';
import Profile from './pages/Profile.jsx';
import Recommendations from './pages/Recommendations.jsx';
import Register from './pages/Register.jsx';
import Settings from './pages/Settings.jsx';
import TravelGuide from './pages/TravelGuide.jsx';
import TripDetail from './pages/TripDetail.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import { useAuth } from './context/AuthContext.jsx';

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/create" element={<AdminCreate />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/trips" element={<MyTrips />} />
        <Route path="/trips/new" element={<CreateTrip />} />
        <Route path="/trips/:tripId" element={<TripDetail />} />
        <Route path="/trips/join/:inviteCode" element={<JoinTrip />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/recommendations" element={<Recommendations />} />
        <Route path="/destinations" element={<Destinations />} />
        <Route path="/destinations/:destinationId" element={<DestinationDetail />} />
        <Route path="/bookmarks" element={<Bookmarks />} />
        <Route path="/guide" element={<TravelGuide />} />
        <Route path="/budget" element={<BudgetPlanner />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/admin" element={user?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
