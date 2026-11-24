import { useState } from 'react';
import { Card, Tabs, Table, Group, Title, Badge, Button, Modal, Text, Image, Loader, Center, Checkbox, Textarea, Stack } from '@mantine/core';
import { IconCheck, IconX } from '@tabler/icons-react';
import { useDeviceRequests, useDevices, useApproveDevice, useRejectDevice, useRevokeDevice } from './useDevices';
import { fetchDevicePhoto } from './devices.service';

export default function DevicesPage() {
  const { data: requests, isLoading: loadingReq } = useDeviceRequests();
  const { data: devices, isLoading: loadingDev } = useDevices();
  
  const approveMut = useApproveDevice();
  const rejectMut = useRejectDevice();
  const revokeMut = useRevokeDevice();

  const [photoModal, setPhotoModal] = useState<{ id: string, url: string } | null>(null);
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  
  const [approveModal, setApproveModal] = useState<string | null>(null);
  const [scopes, setScopes] = useState<string[]>(['SCAN', 'PRODUCT_READ', 'HISTORY_READ', 'VEHICLE_READ', 'WARRANTY_CLAIM']);

  const handleViewPhoto = async (id: string) => {
    try {
      const url = await fetchDevicePhoto(id);
      setPhotoModal({ id, url });
    } catch (e) {
      alert('No se pudo cargar la foto');
    }
  };

  const handleConfirmReject = () => {
    if (!rejectModal || !rejectReason) return;
    rejectMut.mutate({ id: rejectModal, reason: rejectReason }, { onSuccess: () => setRejectModal(null) });
  };

  const handleConfirmApprove = () => {
    if (!approveModal) return;
    approveMut.mutate({ id: approveModal, scopes }, { onSuccess: () => setApproveModal(null) });
  };

  return (
    <div>
      <Title order={2} mb="md">Gestión de Dispositivos Móviles</Title>

      <Tabs defaultValue="requests">
        <Tabs.List>
          <Tabs.Tab value="requests">Solicitudes Pendientes</Tabs.Tab>
          <Tabs.Tab value="devices">Dispositivos Activos/Revocados</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="requests" pt="md">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            {loadingReq ? <Center><Loader /></Center> : (
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Dispositivo</Table.Th>
                    <Table.Th>Responsable</Table.Th>
                    <Table.Th>Fecha</Table.Th>
                    <Table.Th>Evidencia</Table.Th>
                    <Table.Th>Acciones</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {requests?.map((req) => (
                    <Table.Tr key={req.id}>
                      <Table.Td>{req.deviceName}</Table.Td>
                      <Table.Td>{req.responsibleName}<br/><Text size="xs" c="dimmed">{req.note}</Text></Table.Td>
                      <Table.Td>{new Date(req.createdAt).toLocaleDateString()}</Table.Td>
                      <Table.Td>
                        <Button size="xs" variant="light" onClick={() => handleViewPhoto(req.id)}>Ver Foto</Button>
                      </Table.Td>
                      <Table.Td>
                        <Group gap="xs">
                          <Button size="xs" color="green" leftSection={<IconCheck size={14} />} onClick={() => setApproveModal(req.id)}>Aprobar</Button>
                          <Button size="xs" color="red" variant="light" leftSection={<IconX size={14} />} onClick={() => setRejectModal(req.id)}>Rechazar</Button>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                  {requests?.length === 0 && (
                    <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed" mt="sm">No hay solicitudes pendientes.</Text></Table.Td></Table.Tr>
                  )}
                </Table.Tbody>
              </Table>
            )}
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="devices" pt="md">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            {loadingDev ? <Center><Loader /></Center> : (
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Nombre</Table.Th>
                    <Table.Th>Responsable</Table.Th>
                    <Table.Th>Alcances</Table.Th>
                    <Table.Th>Expira</Table.Th>
                    <Table.Th>Estado</Table.Th>
                    <Table.Th>Acción</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {devices?.map((dev) => (
                    <Table.Tr key={dev.id}>
                      <Table.Td>{dev.name}</Table.Td>
                      <Table.Td>{dev.responsibleName}</Table.Td>
                      <Table.Td>{dev.scopes.length} alcances</Table.Td>
                      <Table.Td>{new Date(dev.credentialExpiresAt).toLocaleDateString()}</Table.Td>
                      <Table.Td>
                        <Badge color={dev.status === 'ACTIVE' ? 'green' : 'red'}>{dev.status}</Badge>
                      </Table.Td>
                      <Table.Td>
                        {dev.status === 'ACTIVE' && (
                          <Button size="xs" color="red" variant="light" onClick={() => revokeMut.mutate(dev.id)}>Revocar</Button>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Card>
        </Tabs.Panel>
      </Tabs>

      {/* Modal de Foto */}
      <Modal opened={!!photoModal} onClose={() => setPhotoModal(null)} title="Fotografía de Evidencia" size="auto">
        {photoModal && <Image src={photoModal.url} alt="Evidencia" radius="md" />}
      </Modal>

      {/* Modal de Aprobación */}
      <Modal opened={!!approveModal} onClose={() => setApproveModal(null)} title="Aprobar Dispositivo">
        <Stack>
          <Text size="sm">Selecciona los permisos (alcances) que tendrá este dispositivo:</Text>
          <Checkbox.Group value={scopes} onChange={setScopes}>
            <Stack gap="xs">
              <Checkbox value="SCAN" label="Escanear códigos" />
              <Checkbox value="PRODUCT_READ" label="Ver productos" />
              <Checkbox value="HISTORY_READ" label="Ver historial" />
              <Checkbox value="VEHICLE_READ" label="Ver vehículos" />
              <Checkbox value="WARRANTY_READ" label="Ver garantías" />
              <Checkbox value="CUSTOMER_DATA_READ" label="Ver datos de cliente (nombre y teléfono)" />
              <Checkbox value="VEHICLE_MODEL_READ" label="Ver modelos de motocicleta" />
              <Checkbox value="WARRANTY_CLAIM" label="Abrir reclamos" />
              <Checkbox value="MOVEMENT_ENTRY" label="Registrar entradas" />
              <Checkbox value="MOVEMENT_EXIT" label="Registrar salidas" />
            </Stack>
          </Checkbox.Group>
          <Button onClick={handleConfirmApprove} loading={approveMut.isPending}>Confirmar Aprobación</Button>
        </Stack>
      </Modal>

      {/* Modal de Rechazo */}
      <Modal opened={!!rejectModal} onClose={() => setRejectModal(null)} title="Rechazar Dispositivo">
        <Stack>
          <Textarea label="Motivo de rechazo" placeholder="Ej. Foto no clara..." required value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
          <Button color="red" onClick={handleConfirmReject} loading={rejectMut.isPending}>Confirmar Rechazo</Button>
        </Stack>
      </Modal>

    </div>
  );
}