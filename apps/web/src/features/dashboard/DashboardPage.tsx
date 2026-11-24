import { Card, Title, SimpleGrid, Text, Badge, Table, Loader, Center, Box } from '@mantine/core';
import { IconPackage, IconAlertTriangle, IconX } from '@tabler/icons-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useSummary } from './useDashboard';
import PageHeader from '@/shared/ui/PageHeader';
import StatCard from '@/shared/ui/StatCard';
import { chartTickStyle, chartAxisLineStyle, chartTooltipProps, chartColors, ChartLegendText } from '@/shared/ui/chart-theme';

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
      <PageHeader title="Resumen General" description="Estado actual del inventario y actividad reciente." />

      <SimpleGrid cols={{ base: 1, xs: 3 }} mb="xl">
        <StatCard
          label="Total de Productos"
          value={data.totalProducts}
          icon={<IconPackage size={20} />}
          iconColor="indigo"
        />
        <StatCard
          label="Stock Bajo"
          value={data.lowStockCount}
          icon={<IconAlertTriangle size={20} />}
          iconColor="orange"
          valueColor="orange"
        />
        <StatCard
          label="Agotados"
          value={data.outOfStockCount}
          icon={<IconX size={20} />}
          iconColor="red"
          valueColor="red"
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, xs: 2 }} mb="xl">
        <Card shadow="sm" padding="lg" withBorder>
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

        <Card shadow="sm" padding="lg" withBorder>
          <Title order={4} mb="md">Resumen de Movimientos</Title>
          {chartData.length === 0 ? (
            <Text c="dimmed" size="sm">Sin datos suficientes para graficar.</Text>
          ) : (
            <Box h={300}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={chartTickStyle} axisLine={chartAxisLineStyle} tickLine={false} />
                  <YAxis tick={chartTickStyle} axisLine={chartAxisLineStyle} tickLine={false} />
                  <Tooltip {...chartTooltipProps} />
                  <Legend formatter={(value) => <ChartLegendText value={value} />} />
                  <Bar dataKey="Cantidad" fill={chartColors.primary} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}
        </Card>
      </SimpleGrid>
    </div>
  );
}
