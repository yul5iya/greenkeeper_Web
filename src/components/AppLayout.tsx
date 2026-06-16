import {
  AppBar,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import SpaIcon from '@mui/icons-material/Spa';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import PeopleIcon from '@mui/icons-material/People';
import ArticleIcon from '@mui/icons-material/Article';
import BackupIcon from '@mui/icons-material/Backup';
import LogoutIcon from '@mui/icons-material/Logout';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../state/AuthContext';
import { LanguageSwitcher } from './LanguageSwitcher';

const drawerWidth = 248;

export function AppLayout() {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const userItems = [
    { to: '/dashboard', label: t('dashboard'), icon: <DashboardIcon /> },
    { to: '/greenhouses', label: t('greenhouses'), icon: <SpaIcon /> },
    { to: '/alerts', label: t('alerts'), icon: <NotificationsActiveIcon /> },
  ];
  const adminItems = [
    { to: '/admin/users', label: t('users'), icon: <PeopleIcon /> },
    { to: '/admin/logs', label: t('logs'), icon: <ArticleIcon /> },
    { to: '/admin/backups', label: t('backups'), icon: <BackupIcon /> },
  ];
  const navItems = auth.role === 'admin' ? adminItems : userItems;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 1, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
            {t('appName')}
          </Typography>
          <LanguageSwitcher />
          <Button
            color="inherit"
            startIcon={<LogoutIcon />}
            sx={{ ml: 2 }}
            onClick={() => {
              auth.logout();
              navigate('/login');
            }}
          >
            {t('logout')}
          </Button>
        </Toolbar>
      </AppBar>
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <List sx={{ px: 1 }}>
          {navItems.map((item) => (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              sx={{ borderRadius: 1, mb: 0.5, '&.active': { bgcolor: 'action.selected' } }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
        {auth.role === 'admin' && <Divider sx={{ my: 1 }} />}
      </Drawer>
      <Box component="main" sx={{ flexGrow: 1, pt: 10, pb: 5 }}>
        <Container maxWidth="xl">
          <Outlet />
        </Container>
      </Box>
    </Box>
  );
}
