import { Title, Text, Stack, Card, Alert, Button } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@/shared/api/api-client';
import { useAuthStore } from '@/features/auth/authStore';

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (e) {
      console.error('Error al cerrar sesión', e);
    } finally {
      clearAuth();
      navigate('/login');
    }
  };

  return (
    <Stack gap="lg" style={{ padding: '2rem' }}>
      <Title order={1}>Control de Inventario - Refaccionaria</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Stack gap="md">
          <Title order={3}>¡Bienvenido, {user?.email}!</Title>
          <Text size="sm" c="dimmed">
            Tu rol es: <strong>{user?.role}</strong>
          </Text>
          <Alert icon={<IconInfoCircle size="1rem" />} color="blue" variant="light">
            Conexión a la API exitosa. Estás autenticado correctamente.
          </Alert>
          <Button color="red" onClick={handleLogout} style={{ width: 'fit-content' }}>
            Cerrar sesión
          </Button>
        </Stack>
      </Card>
    </Stack>
  );
}