import { Title, Text, Stack, Card, Alert } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';

export default function DashboardPage() {
  return (
    <Stack gap="lg">
      <Title order={1}>Control de Inventario - Refaccionaria</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Stack gap="md">
          <Title order={3}>Configuración Inicial Completada</Title>
          <Alert icon={<IconInfoCircle size="1rem" />} color="blue" variant="light">
            Conexión a la API: {import.meta.env.VITE_API_URL}
          </Alert>
          <Text size="sm" c="dimmed">
            Esta es la pantalla temporal de Dashboard. Aquí se integrarán las gráficas, 
            resumen de movimientos y alertas de stock bajo en los siguientes requerimientos.
          </Text>
        </Stack>
      </Card>
    </Stack>
  );
}