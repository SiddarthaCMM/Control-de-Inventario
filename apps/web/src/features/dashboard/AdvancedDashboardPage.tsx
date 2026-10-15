import { useState } from 'react';
import { Card, Title, SimpleGrid, Text, Group, Select, Stack, Loader, Center, Badge } from '@mantine/core';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useAdvancedSummary } from './useDashboard';
import { useCategories } from '@/features/products/useProducts';
import PageHeader from '@/shared/ui/PageHeader';
import { chartTickStyle, chartAxisLineStyle, chartTooltipProps, ChartLegendText } from '@/shared/ui/chart-theme';

const PIE_COLORS = ['#8884d8', '#83a6ed', '#8dd1e1', '#82ca9d', '#a2d47c', '#ffc658', '#ff8042', '#ff6363', '#bc5090'];

export default function AdvancedDashboardPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>('');

  const { data: categories } = useCategories();
  const { data, isLoading } = useAdvancedSummary({ 
    from: from || undefined, 
    to: to || undefined, 
    categoryId: categoryId || undefined 
  });

  if (isLoading || !data) return <Center h={400}><Loader size="lg" /></Center>;

  // Formatear datos para Recharts
  const categoryData = Object.entries(data.inventory.categoryDistribution).map(([name, value]) => ({ name, value }));
  const topProductsData = data.inventory.topMovedProducts.map(p => ({
    name: p.product?.sku || 'N/A',
    Movimientos: p.movements
  }));

  return (
    <div>
      <PageHeader title="Dashboard Avanzado" description="Análisis detallado del inventario y tendencias." />

      <Card shadow="sm" padding="lg" radius="md" withBorder mb="xl">
        <Group>
                    <Select label="Categoría" placeholder="Todas" data={categories?.map((c: any) => ({ value: c.id, label: c.name })) || []} value={categoryId} onChange={setCategoryId} clearable />
          {/* Para simplificar, omitimos DatePicker y usamos inputs de texto ISO, pero puedes instalar @mantine/dates si lo prefieres */}
          <Select label="Desde" placeholder="2026-01-01" data={[]} value={from} onChange={(v) => setFrom(v || '')} />
          <Select label="Hasta" placeholder="2026-12-31" data={[]} value={to} onChange={(v) => setTo(v || '')} />
        </Group>
      </Card>

      <SimpleGrid cols={{ base: 1, xs: 3 }} mb="xl">
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Text fw={500} size="sm" c="dimmed">Valor Estimado Inventario</Text>
          <Text fw={700} size="xl" mt="xs">${data.inventory.estimatedValue.toFixed(2)}</Text>
        </Card>
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Text fw={500} size="sm" c="dimmed">Stock Muerto (Sin movimientos)</Text>
          <Text fw={700} size="xl" mt="xs">{data.inventory.deadStockCount} productos</Text>
        </Card>
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Text fw={500} size="sm" c="dimmed">Variación de Movimientos</Text>
          <Group mt="xs">
            <Text fw={700} size="xl">{data.trends.current}</Text>
            <Badge color={data.trends.variationPercentage >= 0 ? 'green' : 'red'}>
              {data.trends.variationPercentage >= 0 ? '+' : ''}{data.trends.variationPercentage}%
            </Badge>
          </Group>
        </Card>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, xs: 2 }} mb="xl">
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Title order={4} mb="md">Distribución por Categoría</Title>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8">
                  {categoryData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip {...chartTooltipProps} />
                <Legend formatter={(value) => <ChartLegendText value={value} />} />
              </PieChart>
            </ResponsiveContainer>
          ) : <Text c="dimmed">Sin datos</Text>}
        </Card>

        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Title order={4} mb="md">Productos Más Movidos</Title>
          {topProductsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topProductsData}>
                <XAxis dataKey="name" tick={chartTickStyle} axisLine={chartAxisLineStyle} tickLine={false} />
                <YAxis tick={chartTickStyle} axisLine={chartAxisLineStyle} tickLine={false} />
                <Tooltip {...chartTooltipProps} />
                <Bar dataKey="Movimientos" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          ) : <Text c="dimmed">Sin datos</Text>}
        </Card>
      </SimpleGrid>

      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Title order={4} mb="md">Resumen de Motocicletas</Title>
        <SimpleGrid cols={{ base: 1, xs: 4 }}>
          <Stack gap="xs">
            <Text size="sm" c="dimmed">Ventas en periodo</Text>
            <Text fw={700} size="xl">{data.vehicles.salesInPeriod}</Text>
          </Stack>
          <Stack gap="xs">
            <Text size="sm" c="dimmed">Reclamos Abiertos</Text>
            <Text fw={700} size="xl" c="red">{data.vehicles.openClaims}</Text>
          </Stack>
          <Stack gap="xs">
            <Text size="sm" c="dimmed">Garantías por vencer</Text>
            <Text fw={700} size="xl" c="orange">{data.vehicles.expiringWarranties}</Text>
          </Stack>
          <Stack gap="xs">
            <Text size="sm" c="dimmed">Modelos en Inventario</Text>
            {data.vehicles.inStockByModel.map((m, i) => (
              <Text key={i} size="sm">{m.model}: {m._count._all}</Text>
            ))}
          </Stack>
        </SimpleGrid>
      </Card>
    </div>
  );
}