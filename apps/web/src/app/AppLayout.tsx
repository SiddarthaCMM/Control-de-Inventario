import { useEffect, useState } from 'react';
import { AppShell, Burger, Group, NavLink, Text, Button, ScrollArea, ThemeIcon, Container } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconLayoutDashboard,
  IconPackage,
  IconLogout,
  IconUsers,
  IconArrowsExchange,
  IconMotorbike,
  IconHistory,
  IconDeviceMobile,
  IconShieldCheck,
  IconCategory,
  IconDatabaseExport,
  IconClipboardList,
  IconClipboardData,
  IconFilter,
  IconMapPin,
  IconChartBar,
  IconPlus,
  IconSettings,
} from '@tabler/icons-react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/shared/api/api-client';
import AlertsBell from '@/features/alerts/AlertsBell';

type Role = string | undefined;

interface SidebarLink {
  to: string;
  label: string;
  icon: typeof IconPackage;
  match: (pathname: string) => boolean;
  adminOnly?: boolean;
}

interface SidebarGroup {
  id: string;
  label: string;
  icon: typeof IconPackage;
  adminOnly?: boolean;
  links: SidebarLink[];
}

const exact = (path: string) => (p: string) => p === path;
const startsWith = (path: string) => (p: string) => p === path || p.startsWith(`${path}/`);

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    id: 'panel',
    label: 'Panel',
    icon: IconLayoutDashboard,
    links: [
      { to: '/', label: 'Resumen', icon: IconLayoutDashboard, match: exact('/') },
      { to: '/dashboard/advanced', label: 'Avanzado', icon: IconChartBar, match: exact('/dashboard/advanced') },
    ],
  },
  {
    id: 'inventario',
    label: 'Inventario',
    icon: IconPackage,
    links: [
      { to: '/products', label: 'Productos', icon: IconPackage, match: startsWith('/products') },
      { to: '/vehicles', label: 'Motocicletas', icon: IconMotorbike, match: startsWith('/vehicles') },
      { to: '/locations', label: 'Ubicaciones', icon: IconMapPin, match: exact('/locations'), adminOnly: true },
      { to: '/catalogs', label: 'Catálogos', icon: IconCategory, match: exact('/catalogs'), adminOnly: true },
    ],
  },
  {
    id: 'operacion',
    label: 'Operación',
    icon: IconArrowsExchange,
    links: [
      { to: '/movements/new', label: 'Registrar movimiento', icon: IconPlus, match: exact('/movements/new') },
      { to: '/movements', label: 'Historial', icon: IconHistory, match: exact('/movements') },
      { to: '/warranty', label: 'Garantías', icon: IconShieldCheck, match: startsWith('/warranty') },
      { to: '/scans/unknown', label: 'Códigos desconocidos', icon: IconClipboardList, match: exact('/scans/unknown'), adminOnly: true },
      { to: '/scan-rules', label: 'Reglas de escaneo', icon: IconFilter, match: exact('/scan-rules'), adminOnly: true },
    ],
  },
  {
    id: 'datos',
    label: 'Datos',
    icon: IconDatabaseExport,
    adminOnly: true,
    links: [
      { to: '/imports', label: 'Importar / Exportar', icon: IconDatabaseExport, match: exact('/imports') },
    ],
  },
  {
    id: 'admin',
    label: 'Administración',
    icon: IconUsers,
    adminOnly: true,
    links: [
      { to: '/users', label: 'Usuarios', icon: IconUsers, match: exact('/users') },
      { to: '/devices', label: 'Dispositivos', icon: IconDeviceMobile, match: exact('/devices') },
      { to: '/audit', label: 'Auditoría', icon: IconClipboardData, match: exact('/audit') },
    ],
  },
  {
    id: 'config',
    label: 'Configuraciones',
    icon: IconSettings,
    links: [
      { to: '/settings', label: 'Configuración', icon: IconSettings, match: exact('/settings') },
    ],
  },
];

const isAdmin = (role: Role) => role === 'ADMIN' || role === 'SUPERADMIN';

export default function AppLayout() {
  const [opened, { toggle }] = useDisclosure();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const admin = isAdmin(user?.role);

  const visibleGroups = SIDEBAR_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter((link) => !link.adminOnly || admin),
  })).filter((group) => !group.adminOnly || admin);

  const activeGroupId = visibleGroups.find((group) =>
    group.links.some((link) => link.match(location.pathname)),
  )?.id;

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  // Abrir automáticamente el grupo que contiene la ruta activa.
  useEffect(() => {
    if (activeGroupId) {
      setOpenGroups((prev) => (prev[activeGroupId] ? prev : { ...prev, [activeGroupId]: true }));
    }
  }, [activeGroupId]);

  const toggleGroup = (id: string) =>
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const go = (to: string) => {
    navigate(to);
    if (window.innerWidth < 768) toggle();
  };

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (e) {}
    clearAuth();
    navigate('/login');
  };

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 264, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding={{ base: 'md', md: 'xl' }}
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <ThemeIcon size={30} radius="md" variant="filled">
              <IconPackage size={18} stroke={1.8} />
            </ThemeIcon>
            <Text fw={600} lh={1.1}>
              Refaccionaria Inventario
            </Text>
          </Group>
          <Group gap="xs" wrap="nowrap">
            <AlertsBell />
            <Text size="sm" c="dimmed" visibleFrom="sm" mx="xs">
              {user?.email}
            </Text>
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              leftSection={<IconLogout size={14} />}
              onClick={handleLogout}
            >
              Salir
            </Button>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="sm">
        <AppShell.Section grow component={ScrollArea}>
          {visibleGroups.map((group) => {
            const GroupIcon = group.icon;
            const isActiveGroup = group.id === activeGroupId;
            return (
              <NavLink
                key={group.id}
                label={group.label}
                leftSection={<GroupIcon size={18} stroke={1.6} />}
                data-group-active={isActiveGroup || undefined}
                opened={openGroups[group.id] ?? isActiveGroup}
                onChange={() => toggleGroup(group.id)}
              >
                {group.links.map((link) => {
                  const LinkIcon = link.icon;
                  return (
                    <NavLink
                      key={link.to}
                      label={link.label}
                      leftSection={<LinkIcon size={16} stroke={1.5} />}
                      active={link.match(location.pathname)}
                      variant="light"
                      onClick={() => go(link.to)}
                    />
                  );
                })}
              </NavLink>
            );
          })}
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        <Container size={1400} p={0}>
          <Outlet />
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
