import {
  Drawer, List, ListItemButton, ListItemIcon, ListItemText, Toolbar,
  Box, Typography, Divider,
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import AssignmentIcon from '@mui/icons-material/Assignment';
import FolderIcon from '@mui/icons-material/Folder';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import SettingsIcon from '@mui/icons-material/Settings';
import PersonIcon from '@mui/icons-material/Person';
import ChatIcon from '@mui/icons-material/Chat';
import GroupsIcon from '@mui/icons-material/Groups';
import CampaignIcon from '@mui/icons-material/Campaign';
import HistoryIcon from '@mui/icons-material/History';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ViewKanbanIcon from '@mui/icons-material/ViewKanban';

const DRAWER_WIDTH = 260;

// Admin: full access
const adminMenu = [
  { label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon /> },
  { label: 'Employees', path: '/employees', icon: <PeopleIcon /> },
  { label: 'Attendance', path: '/attendance', icon: <AccessTimeIcon /> },
  { label: 'Leaves', path: '/leaves', icon: <EventBusyIcon /> },
  { label: 'Projects', path: '/projects', icon: <FolderIcon /> },
  { label: 'Tasks', path: '/tasks', icon: <AssignmentIcon /> },
  { label: 'Kanban Board', path: '/kanban', icon: <ViewKanbanIcon /> },
  { label: 'Reports', path: '/reports', icon: <AssessmentIcon /> },
  { label: 'Calendar', path: '/calendar', icon: <CalendarMonthIcon /> },
  { label: 'Performance', path: '/performance', icon: <EmojiEventsIcon /> },
  { label: 'Meetings', path: '/meetings', icon: <GroupsIcon /> },
  { label: 'Announcements', path: '/announcements', icon: <CampaignIcon /> },
  { label: 'Chat', path: '/chat', icon: <ChatIcon /> },
  { label: 'Activity Logs', path: '/activity-logs', icon: <HistoryIcon /> },
  { label: 'Settings', path: '/settings', icon: <SettingsIcon /> },
];

// Employee: attendance flow + own tasks/kanban only
const employeeMenu = [
  { label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon /> },
  { label: 'Attendance', path: '/attendance', icon: <AccessTimeIcon /> },
  { label: 'My Tasks', path: '/tasks', icon: <AssignmentIcon /> },
  { label: 'Kanban Board', path: '/kanban', icon: <ViewKanbanIcon /> },
  { label: 'Profile', path: '/profile', icon: <PersonIcon /> },
];

const Sidebar = ({ open, onClose, variant = 'permanent' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((s) => s.auth);
  const menu = user?.role === 'admin' ? adminMenu : employeeMenu;

  const content = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ px: 2 }}>
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1.25, cursor: 'pointer' }}
          onClick={() => navigate('/dashboard')}
        >
          <Box
            component="img"
            src="/logo.png"
            alt="MUTHURA.IN"
            sx={{ width: 40, height: 40, objectFit: 'contain', borderRadius: '50%' }}
          />
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}>
              MUTHURA.IN
            </Typography>
            <Typography variant="caption" sx={{ color: 'primary.main', fontSize: 10, fontWeight: 600 }}>
              Work Management
            </Typography>
          </Box>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{ flex: 1, px: 1.25, py: 1.5, overflow: 'auto' }}>
        {menu.map((item) => {
          const active = location.pathname.startsWith(item.path);
          return (
            <ListItemButton
              key={item.path}
              selected={active}
              onClick={() => {
                navigate(item.path);
                if (variant === 'temporary') onClose?.();
              }}
              sx={{
                borderRadius: 1.5,
                mb: 0.25,
                py: 0.9,
                color: active ? 'primary.main' : 'text.secondary',
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  color: 'primary.main',
                  '& .MuiListItemIcon-root': { color: 'primary.main' },
                  '&:hover': { bgcolor: 'action.selected' },
                },
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.label}
                slotProps={{ primary: { sx: { fontSize: 13.5, fontWeight: active ? 700 : 500 } } }}
              />
            </ListItemButton>
          );
        })}
      </List>
      <Box sx={{ px: 2, py: 1.5, borderTop: 1, borderColor: 'divider' }}>
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
          {user?.role === 'admin' ? 'Admin workspace' : 'Employee workspace'}
        </Typography>
        <Typography variant="caption" sx={{ color: 'primary.main' }}>
          Mon–Sat working days
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Drawer
      variant={variant}
      open={open}
      onClose={onClose}
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
        },
      }}
    >
      {content}
    </Drawer>
  );
};

export { DRAWER_WIDTH };
export default Sidebar;
