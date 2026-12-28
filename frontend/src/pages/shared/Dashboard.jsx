import { useSelector } from 'react-redux';
import AdminDashboard from '../admin/AdminDashboard';
import EmployeeDashboard from '../employee/EmployeeDashboard';

const Dashboard = () => {
  const { user } = useSelector((s) => s.auth);
  return user?.role === 'admin' ? <AdminDashboard /> : <EmployeeDashboard />;
};

export default Dashboard;
