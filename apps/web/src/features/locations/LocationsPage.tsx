import { useState } from 'react';
import { Card, Table, Group, Title, Button, Modal, TextInput, Select, Badge, ActionIcon, Stack } from '@mantine/core';
import { IconPlus, IconEdit, IconBan } from '@tabler/icons-react';
import { useLocations, useCreateLocation, useUpdateLocation, useInactivateLocation } from './useLocations';

export default function LocationsPage() {
  const { data: locations, isLoading } = useLocations();
  const createMut = useCreateLocation();
  const updateMut = useUpdateLocation();
  const inactivateMut = useInactivateLocation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('ALMACEN');
  const [code, setCode] = useState('');

  const openCreate = () => {
    setEditingId(null);
    setName(''); setType('ALMACEN'); setCode('');
    setModalOpen(true);
  };

  const openEdit = (loc: any) => {
    setEditingId(loc.id);
    setName(loc.name); setType(loc.type); setCode(loc.code);
    setModalOpen(true);
  };

  const handleSubmit = () => {
    const payload = { name, type, code };
    if (editingId) {
      updateMut.mutate({ id: editingId, payload }, { onSuccess: () => setModalOpen(false) });
    } else {
      createMut.mutate(payload, { onSuccess: () => setModalOpen(false) });
    }
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Title order={2}>Gestión de Ubicaciones</Title>
        <Button leftSection={<IconPlus size={16} />} onClick={openCreate}>Nueva Ubicación</Button>
      </Group>

      <Card shadow="sm" padding="lg" radius="md" withBorder>
        {isLoading ? <div>Cargando...</div> : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Nombre</Table.Th>
                <Table.Th>Código</Table.Th>
                <Table.Th>Tipo</Table.Th>
                <Table.Th>Estado</Table.Th>
                <Table.Th>Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {locations?.map((loc) => (
                <Table.Tr key={loc.id}>
                  <Table.Td>{loc.name}</Table.Td>
                  <Table.Td style={{ fontFamily: 'monospace' }}>{loc.code}</Table.Td>
                  <Table.Td><Badge variant="light">{loc.type}</Badge></Table.Td>
                  <Table.Td><Badge color={loc.status === 'ACTIVE' ? 'green' : 'gray'}>{loc.status}</Badge></Table.Td>
                  <Table.Td>
                    <Group gap="xs">
                      <ActionIcon variant="light" color="indigo" onClick={() => openEdit(loc)} disabled={loc.code === 'MAIN'}>
                        <IconEdit size={16} />
                      </ActionIcon>
                      <ActionIcon variant="light" color="red" onClick={() => inactivateMut.mutate(loc.id)} disabled={loc.code === 'MAIN' || loc.status === 'INACTIVE'}>
                        <IconBan size={16} />
                      </ActionIcon>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Editar Ubicación" : "Nueva Ubicación"}>
        <Stack gap="md">
          <TextInput label="Nombre" placeholder="Ej. Estante A1" value={name} onChange={(e) => setName(e.target.value)} required />
          <TextInput label="Código Escaneable" placeholder="Ej. EST-A1" value={code} onChange={(e) => setCode(e.target.value)} required disabled={editingId ? true : false} />
          <Select 
            label="Tipo" 
            value={type} 
            onChange={(v) => setType(v || 'ALMACEN')} 
            data={[
              { value: 'ALMACEN', label: 'Almacén' },
              { value: 'ZONA', label: 'Zona' },
              { value: 'ESTANTE', label: 'Estante' },
              { value: 'SUCURSAL', label: 'Sucursal' },
            ]} 
          />
          <Button onClick={handleSubmit} loading={createMut.isPending || updateMut.isPending}>Guardar</Button>
        </Stack>
      </Modal>
    </div>
  );
}