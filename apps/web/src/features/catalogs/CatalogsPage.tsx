import { useState } from 'react';
import { Card, Tabs, Table, Group, Title, Button, Modal, TextInput, NumberInput, Badge, Text } from '@mantine/core';
import { IconPlus, IconEdit } from '@tabler/icons-react';
import { useCategoriesAdmin, useCreateCategory, useUpdateCategory, useVehicleModels, useCreateVehicleModel, useUpdateVehicleModel } from './useCatalogs';

export default function CatalogsPage() {
  return (
    <div>
      <Title order={2} mb="md">Administración de Catálogos</Title>
      
      <Tabs defaultValue="categories">
        <Tabs.List>
          <Tabs.Tab value="categories">Categorías de Refacciones</Tabs.Tab>
          <Tabs.Tab value="models">Modelos de Motocicleta</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="categories" pt="md">
          <CategoriesTab />
        </Tabs.Panel>

        <Tabs.Panel value="models" pt="md">
          <ModelsTab />
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}

function CategoriesTab() {
  const { data: categories, isLoading } = useCategoriesAdmin();
  const createMut = useCreateCategory();
  const updateMut = useUpdateCategory();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');

  const handleSubmit = () => {
    if (editingId) {
      updateMut.mutate({ id: editingId, name }, { onSuccess: () => setModalOpen(false) });
    } else {
      createMut.mutate(name, { onSuccess: () => setModalOpen(false) });
    }
  };

  return (
    <Card shadow="sm" padding="lg" radius="md" withBorder>
      <Group justify="flex-end" mb="md">
        <Button leftSection={<IconPlus size={16} />} onClick={() => { setEditingId(null); setName(''); setModalOpen(true); }}>Nueva Categoría</Button>
      </Group>
      
      {!isLoading && (
        <Table striped highlightOnHover>
          <Table.Thead><Table.Tr><Table.Th>Nombre</Table.Th><Table.Th>Estado</Table.Th><Table.Th>Acciones</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>
            {categories?.map((c: any) => (
              <Table.Tr key={c.id}>
                <Table.Td>{c.name}</Table.Td>
                <Table.Td><Badge color={c.status === 'ACTIVE' ? 'green' : 'gray'}>{c.status}</Badge></Table.Td>
                <Table.Td>
                  <Button variant="light" size="xs" leftSection={<IconEdit size={14} />} onClick={() => { setEditingId(c.id); setName(c.name); setModalOpen(true); }}>Editar</Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Editar Categoría" : "Nueva Categoría"}>
        <TextInput label="Nombre de la categoría" value={name} onChange={(e) => setName(e.target.value)} required />
        <Button mt="md" onClick={handleSubmit} loading={createMut.isPending || updateMut.isPending}>Guardar</Button>
      </Modal>
    </Card>
  );
}

function ModelsTab() {
  const { data: models, isLoading } = useVehicleModels();
  const createMut = useCreateVehicleModel();
  const updateMut = useUpdateVehicleModel();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [yearFrom, setYearFrom] = useState<number | ''>('');
  const [yearTo, setYearTo] = useState<number | ''>('');
  const [engineCc, setEngineCc] = useState<number | ''>('');

  const handleSubmit = () => {
    const payload = { brand, model, yearFrom: yearFrom ? Number(yearFrom) : null, yearTo: yearTo ? Number(yearTo) : null, engineCc: engineCc ? Number(engineCc) : null };
    if (editingId) {
      updateMut.mutate({ id: editingId, payload }, { onSuccess: () => setModalOpen(false) });
    } else {
      createMut.mutate(payload, { onSuccess: () => setModalOpen(false) });
    }
  };

  return (
    <Card shadow="sm" padding="lg" radius="md" withBorder>
      <Group justify="flex-end" mb="md">
        <Button leftSection={<IconPlus size={16} />} onClick={() => { setEditingId(null); setBrand(''); setModel(''); setYearFrom(''); setYearTo(''); setEngineCc(''); setModalOpen(true); }}>Nuevo Modelo</Button>
      </Group>

      {!isLoading && (
        <Table striped highlightOnHover>
          <Table.Thead>
            <Table.Tr><Table.Th>Marca</Table.Th><Table.Th>Modelo</Table.Th><Table.Th>Años</Table.Th><Table.Th>Cilindrada</Table.Th><Table.Th>Acciones</Table.Th></Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {models?.map((m: any) => (
              <Table.Tr key={m.id}>
                <Table.Td>{m.brand}</Table.Td>
                <Table.Td>{m.model}</Table.Td>
                <Table.Td>{m.yearFrom || '?'} - {m.yearTo || '?'}</Table.Td>
                <Table.Td>{m.engineCc ? `${m.engineCc}cc` : 'N/A'}</Table.Td>
                <Table.Td>
                  <Button variant="light" size="xs" leftSection={<IconEdit size={14} />} onClick={() => {
                    setEditingId(m.id); setBrand(m.brand); setModel(m.model); setYearFrom(m.yearFrom || ''); setYearTo(m.yearTo || ''); setEngineCc(m.engineCc || ''); setModalOpen(true);
                  }}>Editar</Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Editar Modelo" : "Nuevo Modelo"} size="lg">
        <Group grow>
          <TextInput label="Marca" value={brand} onChange={(e) => setBrand(e.target.value)} required />
          <TextInput label="Modelo" value={model} onChange={(e) => setModel(e.target.value)} required />
        </Group>
        <Group grow mt="md">
          <NumberInput label="Año Desde" value={yearFrom} onChange={(v) => setYearFrom(v as number)} />
          <NumberInput label="Año Hasta" value={yearTo} onChange={(v) => setYearTo(v as number)} />
          <NumberInput label="Cilindrada (cc)" value={engineCc} onChange={(v) => setEngineCc(v as number)} />
        </Group>
        <Button mt="md" onClick={handleSubmit} loading={createMut.isPending || updateMut.isPending}>Guardar</Button>
      </Modal>
    </Card>
  );
}