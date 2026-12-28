import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

/** Restrict routes to specific roles (default: admin only). */
const RoleRoute = ({ roles = ['admin'], children }) => {
  const { user } = useSelector((s) => s.auth);
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

export default RoleRoute;
