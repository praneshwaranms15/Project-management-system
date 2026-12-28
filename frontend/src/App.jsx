import { useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { Provider, useSelector } from 'react-redux';
import { SnackbarProvider } from 'notistack';
import store from './redux/store';
import { getTheme } from './utils/theme';
import MainLayout from './layouts/MainLayout';
import RoleRoute from './components/common/RoleRoute';
import Login from './pages/auth/Login';
import ChangePassword from './pages/auth/ChangePassword';
import ForgotPassword from './pages/auth/ForgotPassword';
import Dashboard from './pages/shared/Dashboard';
import Attendance from './pages/shared/Attendance';
import Leaves from './pages/shared/Leaves';
import Tasks from './pages/shared/Tasks';
import TaskDetail from './pages/shared/TaskDetail';
import Kanban from './pages/shared/Kanban';
import Projects from './pages/shared/Projects';
import ProjectDetail from './pages/shared/ProjectDetail';
import Calendar from './pages/shared/Calendar';
import Profile from './pages/shared/Profile';
import Performance from './pages/shared/Performance';
import Chat from './pages/shared/Chat';
import Notes from './pages/shared/Notes';
import Meetings from './pages/shared/Meetings';
import Announcements from './pages/shared/Announcements';
import Employees from './pages/admin/Employees';
import Reports from './pages/admin/Reports';
import Settings from './pages/admin/Settings';
import ActivityLogs from './pages/admin/ActivityLogs';
import WorkLog from './pages/employee/WorkLog';
import Timesheet from './pages/employee/Timesheet';

const AdminOnly = ({ children }) => <RoleRoute roles={['admin']}>{children}</RoleRoute>;

const AppRoutes = () => {
  const { mode } = useSelector((s) => s.theme);
  const theme = useMemo(() => getTheme(mode), [mode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SnackbarProvider maxSnack={3} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/change-password" element={<ChangePassword />} />
            <Route element={<MainLayout />}>
              {/* Employee + Admin */}
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/tasks/:id" element={<TaskDetail />} />
              <Route path="/kanban" element={<Kanban />} />
              <Route path="/profile" element={<Profile />} />

              {/* Admin only */}
              <Route path="/employees" element={<AdminOnly><Employees /></AdminOnly>} />
              <Route path="/leaves" element={<AdminOnly><Leaves /></AdminOnly>} />
              <Route path="/projects" element={<AdminOnly><Projects /></AdminOnly>} />
              <Route path="/projects/:id" element={<AdminOnly><ProjectDetail /></AdminOnly>} />
              <Route path="/calendar" element={<AdminOnly><Calendar /></AdminOnly>} />
              <Route path="/performance" element={<AdminOnly><Performance /></AdminOnly>} />
              <Route path="/chat" element={<AdminOnly><Chat /></AdminOnly>} />
              <Route path="/notes" element={<AdminOnly><Notes /></AdminOnly>} />
              <Route path="/meetings" element={<AdminOnly><Meetings /></AdminOnly>} />
              <Route path="/announcements" element={<AdminOnly><Announcements /></AdminOnly>} />
              <Route path="/reports" element={<AdminOnly><Reports /></AdminOnly>} />
              <Route path="/settings" element={<AdminOnly><Settings /></AdminOnly>} />
              <Route path="/activity-logs" element={<AdminOnly><ActivityLogs /></AdminOnly>} />
              <Route path="/work-log" element={<AdminOnly><WorkLog /></AdminOnly>} />
              <Route path="/timesheet" element={<AdminOnly><Timesheet /></AdminOnly>} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </SnackbarProvider>
    </ThemeProvider>
  );
};

const App = () => (
  <Provider store={store}>
    <AppRoutes />
  </Provider>
);

export default App;
