import { useAuth } from '../context/AuthContext';
import DashboardLayout from './DashboardLayout';
import PublicLayout from './PublicLayout';

export default function AdaptiveLayout() {
  const { user } = useAuth();
  return user ? <DashboardLayout /> : <PublicLayout />;
}
