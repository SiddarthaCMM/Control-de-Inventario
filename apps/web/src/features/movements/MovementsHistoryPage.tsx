import { useState } from 'react';
import { Card, Table, Select, Group, Pagination, Title, Loader, Center, Badge, Text } from '@mantine/core';
import { useMovements } from './useMovements';

export default function MovementsHistoryPage() {
  const [type, setType] = useState<string | null>('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useMovements({ type: type || undefined, page });

  const getTypeColor = (type: string) => {
    if (type === 'ENTRY') return 'green';
    if (type === 'EXIT') return 'red';
    if (type === 'ADJUSTMENT') return 'orange';
    if (type === 'TRANSFER') return 'blue';
    return 'gray';
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      ENTRY: 'Entrada',
      EXIT: 'Salida',
      ADJUSTMENT: 'Ajuste',
      TRANSFER: 'Transferencia'
    };
    return labels[type] || type;
  };

  return (
    <div>
      <Title order={2} mb="md">Historial de Movimientos</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Group justify="flex-end" mb="md">
          <Select
            placeholder="Filtrar por tipo"
            value={type}
            onChange={(val) => { setType(val); setPage(1); }}
            data={[
              { value: '', label: 'Todos' },
              { value: 'ENTRY', label: 'Entradas' },
              { value: 'EXIT', label: 'Salidas' },
              { value: 'ADJUSTMENT', label: 'Ajustes' },
              { value: 'TRANSFER', label: 'Transferencias' },
            ]}
            clearable
            style={{ width: 220 }}
          />
        </Group>

        {isLoading ? (
          <Center h={300}><Loader /></Center>
        ) : (
          <>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Fecha</Table.Th>
                  <Table.Th>Producto</Table.Th>
                  <Table.Th>Tipo</Table.Th>
                  <Table.Th>Cantidad</Table.Th>
                  <Table.Th>Stock Antes</Table.Th>
                  <Table.Th>Stock Después</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data?.data.map((m) => (
                  <Table.Tr key={m.id}>
                    <Table.Td>{new Date(m.occurredAt).toLocaleString()}</Table.Td>
                    <Table.Td>{m.product?.name || 'N/A'}</Table.Td>
                    <Table.Td>
                      <Badge color={getTypeColor(m.type)} variant="light">
                        {getTypeLabel(m.type)}
                      </Badge>
                    </Table.Td>
                    <Table.Td fw={700} c={m.type === 'ENTRY' || m.type === 'TRANSFER' ? 'green' : 'red'}>
                      {m.type === 'ENTRY' || m.type === 'TRANSFER' ? '+' : '-'}{m.quantity}
                    </Table.Td>
                    <Table.Td c="dimmed">{m.stockBefore}</Table.Td>
                    <Table.Td c="dimmed">{m.stockAfter}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>

            {data && data.meta.totalPages > 1 && (
              <Group justify="center" mt="md">
                <Pagination 
                  total={data.meta.totalPages} 
                  value={page} 
                  onChange={setPage} 
                />
              </Group>
            )}
            
            {data && data.data.length === 0 && (
              <Center mt="xl">
                <Text c="dimmed">No hay movimientos que coincidan con el filtro.</Text>
              </Center>
            )}
          </>
        )}
      </Card>
    </div>
  );
}