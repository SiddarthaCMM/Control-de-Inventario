import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Table, TextInput, Select, Group, Title, Loader, Center, Badge, Button } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useVehicles } from './useVehicles';

export default function VehiclesListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string | null>('');

  const { data, isLoading } = useVehicles({ q: search, status: status || undefined, page: 1 });

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Title order={2}>Motocicletas (VIN)</Title>
        <Button leftSection={<IconPlus size={16} />} onClick={() => navigate('/vehicles/new')}>
          Nueva Moto
        </Button>
      </Group>

      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Group justify="space-between" mb="md">
          <TextInput
            placeholder="Buscar por VIN, marca o modelo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 300 }}
          />
          <Select
            placeholder="Estado"
            value={status}
            onChange={(val) => setStatus(val)}
            data={[
              { value: '', label: 'Todos' },
              { value: 'IN_STOCK', label: 'En Inventario' },
              { value: 'SOLD', label: 'Vendida' },
              { value: 'RETURNED', label: 'Devuelta' },
            ]}
            clearable
            style={{ width: 180 }}
          />
        </Group>

        {isLoading ? (
          <Center h={200}><Loader /></Center>
        ) : (
          <>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>VIN</Table.Th>
                  <Table.Th>Marca</Table.Th>
                  <Table.Th>Modelo</Table.Th>
                  <Table.Th>Año</Table.Th>
                  <Table.Th>Estado</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data?.data.map((v) => (
                  <Table.Tr key={v.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/vehicles/${v.id}`)}>
                    <Table.Td style={{ fontFamily: 'monospace' }}>{v.vin}</Table.Td>
                    <Table.Td>{v.brand}</Table.Td>
                    <Table.Td>{v.model}</Table.Td>
                    <Table.Td>{v.year}</Table.Td>
                    <Table.Td>
                      <Badge color={v.status === 'IN_STOCK' ? 'green' : v.status === 'SOLD' ? 'blue' : 'orange'}>
                        {v.status === 'IN_STOCK' ? 'En Inventario' : v.status === 'SOLD' ? 'Vendida' : 'Devuelta'}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </>
        )}
      </Card>
    </div>
  );
}