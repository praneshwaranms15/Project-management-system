
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

const RoleRoute = ({ roles = ['admin'], children }) => {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (!user) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default RoleRoute;
