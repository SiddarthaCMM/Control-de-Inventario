import { Card, Title, SimpleGrid, Text, Group, Badge, Table, Loader, Center, Box } from '@mantine/core';
import { IconPackage, IconAlertTriangle, IconX } from '@tabler/icons-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useSummary } from './useDashboard';

export default function DashboardPage() {
  const { data, isLoading } = useSummary();

  if (isLoading || !data) {
    return <Center h={400}><Loader size="lg" /></Center>;
  }

  // Formatear datos para la gráfica de Recharts
  const chartData = data.movementsByDay.map(m => ({
    name: m.type === 'ENTRY' ? 'Entradas' : 'Salidas',
    Cantidad: m.totalQuantity,
    Movimientos: m.count
  }));

  return (
    <div>
      <Title order={2} mb="md">Resumen General</Title>

      <SimpleGrid cols={{ base: 1, xs: 3 }} mb="xl">
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="xs">
            <Text fw={500} size="sm" c="dimmed">Total de Productos</Text>
            <IconPackage size={20} color="blue" />
          </Group>
          <Text fw={700} size="xl">{data.totalProducts}</Text>
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="xs">
            <Text fw={500} size="sm" c="dimmed">Stock Bajo</Text>
            <IconAlertTriangle size={20} color="orange" />
          </Group>
          <Text fw={700} size="xl" c="orange">{data.lowStockCount}</Text>
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Group justify="space-between" mb="xs">
            <Text fw={500} size="sm" c="dimmed">Agotados</Text>
            <IconX size={20} color="red" />
          </Group>
          <Text fw={700} size="xl" c="red">{data.outOfStockCount}</Text>
        </Card>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, xs: 2 }} mb="xl">
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Title order={4} mb="md">Movimientos Recientes</Title>
          {data.recentMovements.length === 0 ? (
            <Text c="dimmed" size="sm">No hay movimientos registrados.</Text>
          ) : (
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Producto</Table.Th>
                  <Table.Th>Tipo</Table.Th>
                  <Table.Th>Cantidad</Table.Th>
                  <Table.Th>Fecha</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.recentMovements.map((m) => (
                  <Table.Tr key={m.id}>
                    <Table.Td>{m.product?.name || 'N/A'}</Table.Td> {/* <-- Quita size="sm" */}
                    <Table.Td>
                      <Badge color={m.type === 'ENTRY' ? 'green' : 'red'} variant="light">
                        {m.type === 'ENTRY' ? 'Entrada' : 'Salida'}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{m.quantity}</Table.Td>
                    <Table.Td c="dimmed">{new Date(m.occurredAt).toLocaleDateString()}</Table.Td> {/* <-- Quita size="xs" */}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Title order={4} mb="md">Resumen de Movimientos</Title>
          {chartData.length === 0 ? (
            <Text c="dimmed" size="sm">Sin datos suficientes para graficar.</Text>
          ) : (
            <Box h={300}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Cantidad" fill="#8884d8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}
        </Card>
      </SimpleGrid>
    </div>
  );
}