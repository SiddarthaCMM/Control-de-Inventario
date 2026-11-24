import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Title, Stack, Group, Text, Badge, Button, Divider, Timeline, Modal, TextInput, NumberInput, Textarea, Loader, Center } from '@mantine/core';
import { IconArrowLeft, IconPoint } from '@tabler/icons-react';
import { useVehicle, useSaleVehicle, useReturnVehicle } from './useVehicles';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/shared/api/api-client';

export default function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: vehicle, isLoading } = useVehicle(id!);
  const saleMut = useSaleVehicle();
  const returnMut = useReturnVehicle();
  const user = useAuthStore((state) => state.user);

  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  
  // Sale form state
  const [warrantyMonths, setWarrantyMonths] = useState(12);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  
  // Return form state
  const [returnReason, setReturnReason] = useState('');

  // WEB-11: Estado para refacciones compatibles
  const [compatibleProducts, setCompatibleProducts] = useState<any[]>([]);

  const canManage = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';

  // WEB-11: Cargar refacciones compatibles cuando la moto se cargue
  useEffect(() => {
    if (!vehicle?.id) return;
    let cancelled = false;
    apiClient
      .get(`/vehicles/${vehicle.id}/compatible-products`)
      .then((res) => {
        if (cancelled) return;
        // Acepta tanto un arreglo directo como una respuesta paginada { data: [...] }.
        const list = Array.isArray(res.data) ? res.data : res.data?.data;
        setCompatibleProducts(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setCompatibleProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [vehicle?.id]);

  if (isLoading) return <Center h={300}><Loader /></Center>;
  if (!vehicle) return <div>No se encontró la motocicleta</div>;

  const events = vehicle.events ?? [];

  const handleSale = () => {
    saleMut.mutate({ id: vehicle.id, payload: { warrantyMonths, customerName, customerPhone } }, {
      onSuccess: () => setSaleModalOpen(false)
    });
  };

  const handleReturn = () => {
    returnMut.mutate({ id: vehicle.id, payload: { reason: returnReason } }, {
      onSuccess: () => setReturnModalOpen(false)
    });
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Group>
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate('/vehicles')}>
            Volver
          </Button>
          <Title order={3}>Ficha de Motocicleta</Title>
        </Group>
        {canManage && vehicle.status === 'IN_STOCK' && (
          <Button color="indigo" onClick={() => setSaleModalOpen(true)}>Registrar Venta</Button>
        )}
        {canManage && vehicle.status === 'SOLD' && (
          <Button color="orange" onClick={() => setReturnModalOpen(true)}>Registrar Devolución</Button>
        )}
      </Group>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Stack gap="xs">
            <Text><strong>VIN:</strong> <span style={{ fontFamily: 'monospace' }}>{vehicle.vin}</span></Text>
            <Text><strong>Marca:</strong> {vehicle.brand}</Text>
            <Text><strong>Modelo:</strong> {vehicle.model}</Text>
            <Text><strong>Año:</strong> {vehicle.year}</Text>
            <Text><strong>Color:</strong> {vehicle.color || 'N/A'}</Text>
            <Text><strong>Existencias del modelo:</strong> {vehicle.modelStock}</Text>
            <Group>
              <Text><strong>Estado:</strong></Text>
              <Badge color={vehicle.status === 'IN_STOCK' ? 'green' : vehicle.status === 'SOLD' ? 'blue' : 'orange'}>
                {vehicle.status === 'IN_STOCK' ? 'En Inventario' : vehicle.status === 'SOLD' ? 'Vendida' : 'Devuelta'}
              </Badge>
            </Group>
            {canManage && vehicle.customerName && (
              <>
                <Divider my="sm" label="Datos del cliente (Solo Admins)" labelPosition="center" />
                <Text><strong>Cliente:</strong> {vehicle.customerName}</Text>
                <Text><strong>Teléfono:</strong> {vehicle.customerPhone || 'N/A'}</Text>
              </>
            )}
          </Stack>
        </Card>

        <Stack gap="md">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Title order={4} mb="md">Línea de Tiempo (Eventos)</Title>
            <Timeline active={events.length - 1} bulletSize={16} lineWidth={2}>
              {events.map((event) => (
                <Timeline.Item key={event.id} bullet={<IconPoint size={8} />} title={String(event.type ?? '').replace(/_/g, ' ')}>
                  <Text size="xs" c="dimmed">{new Date(event.occurredAt).toLocaleString()}</Text>
                  {event.reason && <Text size="sm">{event.reason}</Text>}
                </Timeline.Item>
              ))}
            </Timeline>
          </Card>

          {/* WEB-11: Card de Refacciones Compatibles */}
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Title order={4} mb="md">Refacciones Compatibles</Title>
            {compatibleProducts.length === 0 ? (
              <Text size="sm" c="dimmed">No hay refacciones asignadas a este modelo.</Text>
            ) : (
              compatibleProducts.map(p => (
                <Group key={p.id} justify="space-between" mb="xs">
                  <Text size="sm">{p.name} <Text size="xs" c="dimmed" span>({p.sku})</Text></Text>
                  <Text size="sm" fw={700} c="green">
                    {p.stock?.reduce((sum: number, s: any) => sum + s.quantity, 0) || 0} pzs
                  </Text>
                </Group>
              ))
            )}
          </Card>
        </Stack>
      </div>

      {/* Modal de Venta */}
      <Modal opened={saleModalOpen} onClose={() => setSaleModalOpen(false)} title="Registrar Venta">
        <Stack gap="md">
          <NumberInput label="Meses de garantía" value={warrantyMonths} onChange={(val) => setWarrantyMonths(val as number)} min={1} required />
          <TextInput label="Nombre del cliente (Opcional)" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          <TextInput label="Teléfono del cliente (Opcional)" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
          <Button onClick={handleSale} loading={saleMut.isPending}>Confirmar Venta</Button>
        </Stack>
      </Modal>

      {/* Modal de Devolución */}
      <Modal opened={returnModalOpen} onClose={() => setReturnModalOpen(false)} title="Registrar Devolución">
        <Stack gap="md">
          <Textarea label="Motivo de devolución" value={returnReason} onChange={(e) => setReturnReason(e.target.value)} required />
          <Button onClick={handleReturn} loading={returnMut.isPending} color="orange">Confirmar Devolución</Button>
        </Stack>
      </Modal>
    </div>
  );
}