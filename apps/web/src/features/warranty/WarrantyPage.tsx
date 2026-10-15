import { useState } from 'react';
import { Card, Tabs, Table, Group, Title, TextInput, Button, Badge, Text, Stack, Modal, Textarea, Loader, Center, Alert } from '@mantine/core';
import { IconSearch, IconCheck, IconX } from '@tabler/icons-react';
import { useWarrantySearch, useClaims, useResolveClaim } from './useWarranty';

export default function WarrantyPage() {
  const [vinSearch, setVinSearch] = useState('');
  const { data: searchResult, isLoading, error } = useWarrantySearch(vinSearch.toUpperCase().trim());
  
  const [claimsFilter, setClaimsFilter] = useState('OPEN');
  const { data: claims, isLoading: loadingClaims } = useClaims(claimsFilter);
  
  const resolveMut = useResolveClaim();

  const [modalState, setModalState] = useState<{ id: string, action: 'APPROVED' | 'REJECTED' | 'RESOLVED' } | null>(null);
  const [resolution, setResolution] = useState('');

  const handleConfirm = () => {
    if (!modalState) return;
    if (modalState.action === 'REJECTED' && !resolution) return;
    resolveMut.mutate({ id: modalState.id, payload: { status: modalState.action, resolution } }, {
      onSuccess: () => {
        setModalState(null);
        setResolution('');
      }
    });
  };

  const getWarrantyColor = (status: string) => {
    if (status === 'ACTIVE') return 'green';
    if (status === 'EXPIRED') return 'red';
    if (status === 'VOIDED') return 'dark';
    return 'gray';
  };

  return (
    <div>
      <Title order={2} mb="md">Garantías y Reclamos</Title>

      <Tabs defaultValue="search">
        <Tabs.List>
          <Tabs.Tab value="search">Consulta por VIN</Tabs.Tab>
          <Tabs.Tab value="claims">Bandeja de Reclamos</Tabs.Tab>
        </Tabs.List>

        {/* Pestaña de Consulta por VIN */}
        <Tabs.Panel value="search" pt="md">
          <Card shadow="sm" padding="lg" radius="md" withBorder mb="xl">
            <Group justify="space-between">
              <TextInput
                placeholder="Escanea o escribe el VIN (17 caracteres)"
                value={vinSearch}
                onChange={(e) => setVinSearch(e.target.value.toUpperCase())}
                style={{ width: 400 }}
                leftSection={<IconSearch size={16} />}
              />
            </Group>
          </Card>

          {isLoading && <Center><Loader /></Center>}
          
          {error && (
            <Alert color="red" title="No encontrado">
              El VIN no está registrado o ocurrió un error.
            </Alert>
          )}

          {searchResult && (
            <Card shadow="sm" padding="lg" radius="md" withBorder>
              <Stack gap="xs">
                <Title order={4}>{searchResult.vehicle.brand} {searchResult.vehicle.model} ({searchResult.vehicle.year})</Title>
                <Text><strong>VIN:</strong> <span style={{ fontFamily: 'monospace' }}>{searchResult.vehicle.vin}</span></Text>
                
                <Group mt="sm">
                  <Text><strong>Estado de Garantía:</strong></Text>
                  <Badge color={getWarrantyColor(searchResult.warranty.status)} size="lg">
                    {searchResult.warranty.status}
                  </Badge>
                </Group>

                {searchResult.warranty.expiresAt && (
                  <Text size="sm" c="dimmed">
                    Vence el: {new Date(searchResult.warranty.expiresAt).toLocaleDateString()} 
                    ({searchResult.warranty.daysRemaining} días restantes)
                  </Text>
                )}
                
                <Text size="sm"><strong>Cobertura:</strong> {searchResult.warranty.coverage || 'N/A'}</Text>
                <Text size="sm"><strong>Reclamos abiertos:</strong> {searchResult.warranty.openClaims}</Text>

                {searchResult.warranty.customer && (
                  <Alert color="indigo" variant="light" mt="sm" title="Datos del Cliente (Confidencial)">
                    <Text size="sm">Nombre: {searchResult.warranty.customer.customerName || 'N/A'}</Text>
                    <Text size="sm">Teléfono: {searchResult.warranty.customer.customerPhone || 'N/A'}</Text>
                  </Alert>
                )}
              </Stack>
            </Card>
          )}
        </Tabs.Panel>

        {/* Pestaña de Bandeja de Reclamos */}
        <Tabs.Panel value="claims" pt="md">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Group justify="flex-end" mb="md">
              <Tabs value={claimsFilter} onChange={(v) => setClaimsFilter(v || 'OPEN')}>
                <Tabs.List>
                  <Tabs.Tab value="OPEN">Abiertos</Tabs.Tab>
                  <Tabs.Tab value="APPROVED">Aprobados</Tabs.Tab>
                  <Tabs.Tab value="RESOLVED">Resueltos</Tabs.Tab>
                </Tabs.List>
              </Tabs>
            </Group>

            {loadingClaims ? <Center><Loader /></Center> : (
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>VIN</Table.Th>
                    <Table.Th>Descripción</Table.Th>
                    <Table.Th>Fecha</Table.Th>
                    <Table.Th>Estado</Table.Th>
                    <Table.Th>Acciones</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {claims?.map((claim) => (
                    <Table.Tr key={claim.id}>
                      <Table.Td style={{ fontFamily: 'monospace' }}>{claim.unit?.vin || 'N/A'}</Table.Td>
                      <Table.Td>{claim.description}</Table.Td>
                      <Table.Td>{new Date(claim.openedAt).toLocaleDateString()}</Table.Td>
                      <Table.Td><Badge>{claim.status}</Badge></Table.Td>
                      <Table.Td>
                        {claim.status === 'OPEN' && (
                          <Group gap="xs">
                            <Button size="xs" color="green" leftSection={<IconCheck size={14} />} onClick={() => { setModalState({ id: claim.id, action: 'APPROVED' }); setResolution(''); }}>Aprobar</Button>
                            <Button size="xs" color="red" variant="light" leftSection={<IconX size={14} />} onClick={() => { setModalState({ id: claim.id, action: 'REJECTED' }); setResolution(''); }}>Rechazar</Button>
                          </Group>
                        )}
                        {claim.status === 'APPROVED' && (
                           <Button size="xs" color="indigo" onClick={() => { setModalState({ id: claim.id, action: 'RESOLVED' }); setResolution(''); }}>Marcar Resuelto</Button>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                  {claims?.length === 0 && (
                    <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed" mt="sm">No hay reclamos en este estado.</Text></Table.Td></Table.Tr>
                  )}
                </Table.Tbody>
              </Table>
            )}
          </Card>
        </Tabs.Panel>
      </Tabs>

      {/* Modal de Resolución */}
      <Modal opened={!!modalState} onClose={() => setModalState(null)} title={`Procesar Reclamo: ${modalState?.action}`}>
        <Stack>
          {modalState?.action === 'REJECTED' && (
            <Textarea label="Motivo de rechazo (Obligatorio)" required value={resolution} onChange={(e) => setResolution(e.target.value)} />
          )}
          {modalState?.action === 'RESOLVED' && (
            <Textarea label="Descripción de la resolución" value={resolution} onChange={(e) => setResolution(e.target.value)} />
          )}
          {modalState?.action === 'APPROVED' && (
            <Text>¿Confirmas la aprobación de este reclamo de garantía?</Text>
          )}
          <Button onClick={handleConfirm} loading={resolveMut.isPending}>Confirmar</Button>
        </Stack>
      </Modal>

    </div>
  );
}