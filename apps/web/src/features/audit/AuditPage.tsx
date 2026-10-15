import { useState } from 'react';
import { Card, Table, Select, Group, Pagination, Title, Loader, Center, Badge, Text, Code, Accordion } from '@mantine/core';
import { useAuditLogs } from './useAudit';

export default function AuditPage() {
  const [action, setAction] = useState<string | null>('');
  const [entity, setEntity] = useState<string | null>('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useAuditLogs({ 
    action: action || undefined, 
    entity: entity || undefined, 
    page 
  });

  const getActionColor = (act: string) => {
    if (act === 'POST') return 'green';
    if (act === 'PATCH' || act === 'PUT') return 'blue';
    if (act === 'DELETE') return 'red';
    return 'gray';
  };

  return (
    <div>
      <Title order={2} mb="md">Visor de Auditoría</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Group justify="flex-end" mb="md">
          <Select
            placeholder="Filtrar por acción"
            value={action}
            onChange={(val) => { setAction(val); setPage(1); }}
            data={[
              { value: '', label: 'Todas' },
              { value: 'POST', label: 'Creaciones' },
              { value: 'PATCH', label: 'Actualizaciones' },
              { value: 'DELETE', label: 'Eliminaciones' },
            ]}
            clearable
            style={{ width: 200 }}
          />
          <Select
            placeholder="Filtrar por módulo"
            value={entity}
            onChange={(val) => { setEntity(val); setPage(1); }}
            data={[
              { value: '', label: 'Todos' },
              { value: 'products', label: 'Productos' },
              { value: 'movements', label: 'Movimientos' },
              { value: 'vehicles', label: 'Vehículos' },
              { value: 'users', label: 'Usuarios' },
              { value: 'devices', label: 'Dispositivos' },
              { value: 'auth', label: 'Autenticación' },
            ]}
            clearable
            style={{ width: 200 }}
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
                  <Table.Th>Actor</Table.Th>
                  <Table.Th>Acción</Table.Th>
                  <Table.Th>Ruta / Entidad</Table.Th>
                  <Table.Th>Detalle</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data?.data.map((log) => (
                  <Table.Tr key={log.id}>
                    <Table.Td>{new Date(log.createdAt).toLocaleString()}</Table.Td>
                    <Table.Td>
                      <Text size="xs">{log.actorType}</Text>
                      <Code>{log.actorId.substring(0, 8)}...</Code>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={getActionColor(log.action)} variant="light">
                        {log.action}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{log.entity}</Text>
                      {log.entityId && <Text size="xs" c="dimmed">ID: {log.entityId.substring(0,8)}...</Text>}
                    </Table.Td>
                    <Table.Td>
                      {log.summary ? (
                        <Accordion>
                          <Accordion.Item value="payload">
                            <Accordion.Control>Ver payload</Accordion.Control>
                            <Accordion.Panel>
                              <Code block>{JSON.stringify(log.summary, null, 2)}</Code>
                            </Accordion.Panel>
                          </Accordion.Item>
                        </Accordion>
                      ) : (
                        <Text size="xs" c="dimmed">N/A</Text>
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
                {data?.data.length === 0 && (
                  <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed" mt="sm">No hay registros de auditoría.</Text></Table.Td></Table.Tr>
                )}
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
          </>
        )}
      </Card>
    </div>
  );
}