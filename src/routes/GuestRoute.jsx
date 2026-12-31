import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/roles';
import LoadingScreen from '../components/LoadingScreen';

export default function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen label="Loading..." />;
  }

  if (user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
}
