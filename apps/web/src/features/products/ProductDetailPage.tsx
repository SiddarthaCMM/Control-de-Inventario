import { useParams, useNavigate } from 'react-router-dom';
import { Card, Title, Stack, Group, Text, Badge, Button, Divider, Table, Loader, Center, Alert } from '@mantine/core';
import { IconArrowLeft, IconEdit, IconArrowsExchange, IconTags } from '@tabler/icons-react';
import { useProduct } from './useProducts';
import { useMovements } from '@/features/movements/useMovements';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const { data: product, isLoading } = useProduct(id!);
  const { data: movementsData } = useMovements({ page: 1 });

  if (isLoading) return <Center h={300}><Loader /></Center>;
  if (!product) return <Alert color="red">Producto no encontrado</Alert>;

  const totalStock = product.stock?.reduce((sum, s) => sum + s.quantity, 0) || 0;

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Group>
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate('/products')}>
            Volver
          </Button>
          <Title order={3}>{product.name}</Title>
        </Group>
        <Group>
          <Button variant="light" leftSection={<IconEdit size={16} />} onClick={() => navigate(`/products/${product.id}/edit`)}>
            Editar
          </Button>
          <Button variant="light" color="teal" leftSection={<IconTags size={16} />} onClick={() => navigate(`/products/${product.id}/labels`)}>
            Ver Etiquetas
          </Button>
          <Button leftSection={<IconArrowsExchange size={16} />} onClick={() => navigate('/movements/new')}>
            Registrar Movimiento
          </Button>
        </Group>
      </Group>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '1rem' }}>
        {/* Columna Izquierda: Datos Generales */}
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Stack gap="xs">
            <Group justify="space-between">
              <Text><strong>SKU:</strong> {product.sku}</Text>
              <Badge color={product.status === 'ACTIVE' ? 'green' : 'gray'}>{product.status}</Badge>
            </Group>
            <Text><strong>Marca:</strong> {product.brand || 'N/A'}</Text>
            <Text><strong>Número de Parte:</strong> {product.partNumber || 'N/A'}</Text>
            <Text><strong>Categoría:</strong> {product.category?.name || 'N/A'}</Text>
            
            {product.description && (
              <>
                <Divider my="sm" />
                <Text size="sm" c="dimmed">{product.description}</Text>
              </>
            )}

            <Divider my="sm" label="Códigos Asociados" labelPosition="center" />
            <Group>
              {product.codes?.map(c => (
                <Badge key={c.id} variant="light" color={c.kind === 'PRIMARY' ? 'blue' : 'gray'}>
                  {c.value}
                </Badge>
              ))}
            </Group>
          </Stack>
        </Card>

        {/* Columna Derecha: Stock y Movimientos */}
        <Stack gap="md">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Group justify="space-between" mb="md">
              <Title order={4}>Existencias por Ubicación</Title>
              <Text fw={700} size="lg" c={totalStock === 0 ? 'red' : totalStock <= 5 ? 'orange' : 'green'}>
                Total: {totalStock}
              </Text>
            </Group>
            <Table striped>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Ubicación</Table.Th>
                  <Table.Th>Cantidad</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {product.stock?.map((s, i) => (
                  <Table.Tr key={i}>
                    <Table.Td>{s.location.name} ({s.location.code})</Table.Td>
                    <Table.Td fw={700}>{s.quantity}</Table.Td>
                  </Table.Tr>
                ))}
                {product.stock?.length === 0 && (
                  <Table.Tr><Table.Td colSpan={2}><Text ta="center" c="dimmed">Sin stock registrado</Text></Table.Td></Table.Tr>
                )}
              </Table.Tbody>
            </Table>
          </Card>

          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Title order={4} mb="md">Movimientos Recientes</Title>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Fecha</Table.Th>
                  <Table.Th>Tipo</Table.Th>
                  <Table.Th>Cantidad</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {movementsData?.data.filter(m => m.product?.sku === product.sku).slice(0, 5).map((m) => (
                  <Table.Tr key={m.id}>
                    <Table.Td>{new Date(m.occurredAt).toLocaleDateString()}</Table.Td>
                    <Table.Td>
                      <Badge color={m.type === 'ENTRY' ? 'green' : m.type === 'EXIT' ? 'red' : 'blue'} variant="light">
                        {m.type}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{m.quantity}</Table.Td>
                  </Table.Tr>
                ))}
                {movementsData?.data.filter(m => m.product?.sku === product.sku).length === 0 && (
                  <Table.Tr><Table.Td colSpan={3}><Text ta="center" c="dimmed">Sin movimientos</Text></Table.Td></Table.Tr>
                )}
              </Table.Tbody>
            </Table>
          </Card>
        </Stack>
      </div>
    </div>
  );
}