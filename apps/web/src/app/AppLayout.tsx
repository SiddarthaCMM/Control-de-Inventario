import { AppShell, Burger, Group, NavLink, Text, Button, Box, ScrollArea } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconLayoutDashboard, IconChartBar, IconPackage, IconLogout, IconUsers, IconArrowsExchange, IconMotorbike, IconHistory, IconDeviceMobile, IconShieldCheck, IconCategory, IconDatabaseExport, IconClipboardList, IconClipboardData, IconFilter, IconMapPin } from '@tabler/icons-react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/shared/api/api-client';
import AlertsBell from '@/features/alerts/AlertsBell';


export default function AppLayout() {
  const [opened, { toggle }] = useDisclosure();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const handleLogout = async () => {
    try { await apiClient.post('/auth/logout'); } catch (e) {}
    clearAuth();
    navigate('/login');
  };

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 250, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
          <Text fw={700}>Refaccionaria Inventario</Text>
          <Group>
            <AlertsBell />
            <Text size="sm" c="dimmed" visibleFrom="sm">{user?.email}</Text>
            <Button variant="subtle" color="red" size="xs" leftSection={<IconLogout size={14} />} onClick={handleLogout}>
              Salir
            </Button>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        <AppShell.Section grow component={ScrollArea}>
          <NavLink
            label="Dashboard"
            color="blue"
            leftSection={<IconLayoutDashboard size={16} stroke={1.5} />}
            active={location.pathname === '/'}
            onClick={() => navigate('/')}
          />
          <NavLink
            label="Productos"
            color="blue"
            leftSection={<IconPackage size={16} stroke={1.5} />}
            active={location.pathname.startsWith('/products')}
            onClick={() => navigate('/products')}
          />
          <NavLink
            label="Usuarios"
            color="blue"
            leftSection={<IconUsers size={16} stroke={1.5} />}
            active={location.pathname === '/users'}
            onClick={() => navigate('/users')}
            style={{ display: user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'block' : 'none' }}
          />
          <NavLink
            label="Movimientos"
            color="blue"
            leftSection={<IconArrowsExchange size={16} stroke={1.5} />}
            active={location.pathname === '/movements/new'}
            onClick={() => navigate('/movements/new')}
          />
          <NavLink
            label="Motocicletas"
            color="blue"
            leftSection={<IconMotorbike size={16} stroke={1.5} />}
            active={location.pathname.startsWith('/vehicles')}
            onClick={() => navigate('/vehicles')}
          />
          <NavLink
            label="Historial"
            color="blue"
            leftSection={<IconHistory size={16} stroke={1.5} />}
            active={location.pathname === '/movements'}
            onClick={() => navigate('/movements')}
          />
          <NavLink
            label="Dispositivos"
            color="blue"
            leftSection={<IconDeviceMobile size={16} stroke={1.5} />}
            active={location.pathname === '/devices'}
            onClick={() => navigate('/devices')}
            style={{ display: user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'block' : 'none' }}
          />
          <NavLink
            label="Garantías"
            color="blue"
            leftSection={<IconShieldCheck size={16} stroke={1.5} />}
            active={location.pathname === '/warranty'}
            onClick={() => navigate('/warranty')}
          />
          <NavLink
            label="Dashboard Avanzado"
            color="blue"
            leftSection={<IconChartBar size={16} stroke={1.5} />}
            active={location.pathname === '/dashboard/advanced'}
            onClick={() => navigate('/dashboard/advanced')}
          />
          <NavLink
            label="Catálogos"
            color="blue"
            leftSection={<IconCategory size={16} stroke={1.5} />}
            active={location.pathname === '/catalogs'}
            onClick={() => navigate('/catalogs')}
            style={{ display: user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'block' : 'none' }}
          />
          <NavLink
            label="Importar / Exportar"
            color="blue"
            leftSection={<IconDatabaseExport size={16} stroke={1.5} />}
            active={location.pathname === '/imports'}
            onClick={() => navigate('/imports')}
            style={{ display: user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'block' : 'none' }}
          />
          <NavLink
            label="Códigos Desconocidos"
            color="blue"
            leftSection={<IconClipboardList size={16} stroke={1.5} />}
            active={location.pathname === '/scans/unknown'}
            onClick={() => navigate('/scans/unknown')}
            style={{ display: user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'block' : 'none' }}
          />
          <NavLink
            label="Auditoría"
            color="blue"
            leftSection={<IconClipboardData size={16} stroke={1.5} />}
            active={location.pathname === '/audit'}
            onClick={() => navigate('/audit')}
            style={{ display: user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'block' : 'none' }}
          />
          <NavLink
            label="Reglas de Escaneo"
            color="blue"
            leftSection={<IconFilter size={16} stroke={1.5} />}
            active={location.pathname === '/scan-rules'}
            onClick={() => navigate('/scan-rules')}
            style={{ display: user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'block' : 'none' }}
          />
          <NavLink 
            label="Ubicaciones" 
            color="blue"
            leftSection={<IconMapPin size={16} stroke={1.5} />}
            active={location.pathname === '/locations'}
            onClick={() => navigate('/locations')}
            style={{ display: user?.role === 'ADMIN' || user?.role === 'SUPERADMIN' ? 'block' : 'none' }} />
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}