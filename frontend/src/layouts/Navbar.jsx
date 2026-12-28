import { useState } from 'react';
import {
  AppBar, Toolbar, IconButton, Typography, Badge, Avatar, Menu, MenuItem,
  Box, InputBase, ListItemIcon, Divider, Tooltip,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SearchIcon from '@mui/icons-material/Search';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import { logout } from '../redux/slices/authSlice';
import { toggleTheme } from '../redux/slices/themeSlice';
import { notificationService, searchService } from '../services';
import { fetchNotifications } from '../redux/slices/notificationSlice';
import { DRAWER_WIDTH } from './Sidebar';

const Navbar = ({ onMenuClick }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const { mode } = useSelector((s) => s.theme);
  const { items, unreadCount } = useSelector((s) => s.notifications);
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifAnchor, setNotifAnchor] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (q.length >= 2) {
      const { data } = await searchService.search(q);
      setSearchResults(data.data);
    } else {
      setSearchResults(null);
    }
  };

  const handleMarkAllRead = async () => {
    await notificationService.markAllRead();
    dispatch(fetchNotifications());
  };

  return (
    <AppBar
      position="fixed"
      color="inherit"
      elevation={0}
      sx={{
        width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
        ml: { md: `${DRAWER_WIDTH}px` },
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Toolbar>
        <IconButton edge="start" onClick={onMenuClick} sx={{ mr: 1, display: { md: 'none' } }}>
          <MenuIcon />
        </IconButton>

        <Box
          sx={{
            display: { xs: 'none', sm: 'flex' },
            alignItems: 'center',
            bgcolor: 'action.hover',
            borderRadius: 2,
            px: 1.5,
            py: 0.5,
            flex: 1,
            maxWidth: 400,
            position: 'relative',
          }}
        >
          <SearchIcon fontSize="small" color="action" />
          <InputBase
            placeholder="Search employees, tasks, projects..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            sx={{ ml: 1, flex: 1, fontSize: 14 }}
          />
          {searchResults && (
            <Box
              sx={{
                position: 'absolute', top: '100%', left: 0, right: 0, mt: 0.5,
                bgcolor: 'background.paper', borderRadius: 2, boxShadow: 3,
                maxHeight: 300, overflow: 'auto', zIndex: 1300, p: 1,
              }}
            >
              {['employees', 'tasks', 'projects'].map((type) =>
                searchResults[type]?.length > 0 ? (
                  <Box key={type} mb={1}>
                    <Typography variant="caption" color="text.secondary" px={1} textTransform="capitalize">
                      {type}
                    </Typography>
                    {searchResults[type].map((item) => (
                      <MenuItem
                        key={item._id}
                        onClick={() => {
                          navigate(`/${type === 'employees' ? 'employees' : type}/${item._id}`);
                          setSearchResults(null);
                          setSearchQuery('');
                        }}
                      >
                        {item.name}
                      </MenuItem>
                    ))}
                  </Box>
                ) : null
              )}
            </Box>
          )}
        </Box>

        <Box flex={1} />

        <Tooltip title={mode === 'light' ? 'Dark mode' : 'Light mode'}>
          <IconButton onClick={() => dispatch(toggleTheme())}>
            {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
          </IconButton>
        </Tooltip>

        <IconButton onClick={(e) => setNotifAnchor(e.currentTarget)}>
          <Badge badgeContent={unreadCount} color="error">
            <NotificationsIcon />
          </Badge>
        </IconButton>

        <Menu
          anchorEl={notifAnchor}
          open={Boolean(notifAnchor)}
          onClose={() => setNotifAnchor(null)}
          PaperProps={{ sx: { width: 320, maxHeight: 400 } }}
        >
          <Box display="flex" justifyContent="space-between" px={2} py={1}>
            <Typography fontWeight={600}>Notifications</Typography>
            <Typography
              variant="caption"
              color="primary"
              sx={{ cursor: 'pointer' }}
              onClick={handleMarkAllRead}
            >
              Mark all read
            </Typography>
          </Box>
          <Divider />
          {items.length === 0 && (
            <MenuItem disabled>No notifications</MenuItem>
          )}
          {items.slice(0, 10).map((n) => (
            <MenuItem
              key={n._id}
              onClick={async () => {
                if (!n.isRead) await notificationService.markRead(n._id);
                dispatch(fetchNotifications());
                if (n.link) navigate(n.link);
                setNotifAnchor(null);
              }}
              sx={{ opacity: n.isRead ? 0.7 : 1, whiteSpace: 'normal' }}
            >
              <Box>
                <Typography variant="body2" fontWeight={n.isRead ? 400 : 600}>{n.title}</Typography>
                <Typography variant="caption" color="text.secondary">{n.message}</Typography>
              </Box>
            </MenuItem>
          ))}
        </Menu>

        <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ ml: 1 }}>
          <Avatar
            src={user?.profileImage}
            sx={{ width: 36, height: 36, bgcolor: 'primary.main' }}
          >
            {user?.name?.[0]}
          </Avatar>
        </IconButton>

        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
          <Box px={2} py={1}>
            <Typography fontWeight={600}>{user?.name}</Typography>
            <Typography variant="caption" color="text.secondary">{user?.email}</Typography>
          </Box>
          <Divider />
          <MenuItem onClick={() => { navigate('/profile'); setAnchorEl(null); }}>
            <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
            Profile
          </MenuItem>
          <MenuItem onClick={handleLogout}>
            <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
            Logout
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
