import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import PageLoader from '../components/PageLoader';

// Layouts
import AuthLayout from '../layouts/AuthLayout';
import StudentLayout from '../layouts/StudentLayout';
import AdminLayout from '../layouts/AdminLayout';

// Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';

// Student Pages
import StudentDashboard from '../pages/student/StudentDashboard';
import BrowseItems from '../pages/student/BrowseItems';
import ReportLostItem from '../pages/student/ReportLostItem';
import ReportFoundItem from '../pages/student/ReportFoundItem';
import MyReports from '../pages/student/MyReports';
import ItemDetails from '../pages/student/ItemDetails';
import SubmitClaim from '../pages/student/SubmitClaim';
import MyClaims from '../pages/student/MyClaims';
import Notifications from '../pages/student/Notifications';
import StudentProfile from '../pages/student/StudentProfile';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageItems from '../pages/admin/ManageItems';
import ManageClaims from '../pages/admin/ManageClaims';
import ManageCategories from '../pages/admin/ManageCategories';
import ManageStudents from '../pages/admin/ManageStudents';
import ReturnedItems from '../pages/admin/ReturnedItems';
import AdminProfile from '../pages/admin/AdminProfile';

function ProtectedRoute({ allowedRole, children }) {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return <PageLoader fullScreen message="Checking session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && role !== allowedRole) {
    return (
      <Navigate
        to={role === ROLES.ADMIN ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    );
  }

  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return <PageLoader fullScreen message="Loading portal..." />;
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={role === ROLES.ADMIN ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    );
  }

  return children;
}

function RootRedirect() {
  const { isAuthenticated, role, loading } = useAuth();
  if (loading) {
    return <PageLoader fullScreen message="Loading Smart Lost & Found Portal..." />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return (
    <Navigate
      to={role === ROLES.ADMIN ? '/admin/dashboard' : '/student/dashboard'}
      replace
    />
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Auth Routes */}
      <Route
        element={
          <PublicOnlyRoute>
            <AuthLayout />
          </PublicOnlyRoute>
        }
      >
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Student Routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRole={ROLES.STUDENT}>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="browse" element={<BrowseItems />} />
        <Route path="report-lost" element={<ReportLostItem />} />
        <Route path="report-found" element={<ReportFoundItem />} />
        <Route path="my-reports" element={<MyReports />} />
        <Route path="items/:id" element={<ItemDetails />} />
        <Route path="claim/:itemId" element={<SubmitClaim />} />
        <Route path="my-claims" element={<MyClaims />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<StudentProfile />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRole={ROLES.ADMIN}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="items" element={<ManageItems />} />
        <Route path="claims" element={<ManageClaims />} />
        <Route path="categories" element={<ManageCategories />} />
        <Route path="students" element={<ManageStudents />} />
        <Route path="returned" element={<ReturnedItems />} />
        <Route path="profile" element={<AdminProfile />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

