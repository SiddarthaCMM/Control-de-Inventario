import { useState } from 'react';
import { Card, Table, Group, Title, Button, Modal, TextInput, Select, NumberInput, Switch, Stack, Text, Code, Alert } from '@mantine/core';
import { IconPlus, IconEdit, IconTrash, IconFlask } from '@tabler/icons-react';
import { useScanRules, useCreateScanRule, useUpdateScanRule, useDeleteScanRule, useTestScanRule } from './useScanRules';
import { ScanRule } from './scan-rules.service';

export default function ScanRulesPage() {
  const { data: rules, isLoading } = useScanRules();
  const createMut = useCreateScanRule();
  const updateMut = useUpdateScanRule();
  const deleteMut = useDeleteScanRule();
  const testMut = useTestScanRule();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [form, setForm] = useState({
    name: '', matchType: 'EXACT', pattern: '', extraction: '', targetKind: 'IGNORE', order: 0, enabled: true
  });

  // Test state
  const [testValue, setTestValue] = useState('');

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ name: '', matchType: 'EXACT', pattern: '', extraction: '', targetKind: 'IGNORE', order: 0, enabled: true });
    setTestValue('');
    setModalOpen(true);
  };

  const openEditModal = (rule: ScanRule) => {
    setEditingId(rule.id);
    setForm({
      name: rule.name,
      matchType: rule.matchType,
      pattern: rule.pattern,
      extraction: rule.extraction || '', 
      targetKind: rule.targetKind,
      order: rule.order,
      enabled: rule.enabled
    });
    setTestValue('');
    setModalOpen(true);
  };

  const handleSubmit = () => {
    if (editingId) {
      updateMut.mutate({ id: editingId, payload: form }, { onSuccess: () => setModalOpen(false) });
    } else {
      createMut.mutate(form, { onSuccess: () => setModalOpen(false) });
    }
  };

  const handleTest = () => {
    testMut.mutate({ ...form, value: testValue });
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Title order={2}>Reglas de Interpretación</Title>
        <Button leftSection={<IconPlus size={16} />} onClick={openCreateModal}>Nueva Regla</Button>
      </Group>

      <Card shadow="sm" padding="lg" radius="md" withBorder>
        {isLoading ? <Text>Cargando...</Text> : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Orden</Table.Th>
                <Table.Th>Nombre</Table.Th>
                <Table.Th>Tipo</Table.Th>
                <Table.Th>Patrón</Table.Th>
                <Table.Th>Destino</Table.Th>
                <Table.Th>Activa</Table.Th>
                <Table.Th>Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rules?.map((r) => (
                <Table.Tr key={r.id}>
                  <Table.Td>{r.order}</Table.Td>
                  <Table.Td>{r.name}</Table.Td>
                  <Table.Td><Code>{r.matchType}</Code></Table.Td>
                  <Table.Td><Code>{r.pattern}</Code></Table.Td>
                  <Table.Td>{r.targetKind}</Table.Td>
                  <Table.Td><Switch checked={r.enabled} disabled /></Table.Td>
                  <Table.Td>
                    <Group gap="xs">
                      <IconEdit size={16} style={{ cursor: 'pointer' }} onClick={() => openEditModal(r)} />
                      <IconTrash size={16} color="red" style={{ cursor: 'pointer' }} onClick={() => deleteMut.mutate(r.id)} />
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
              {rules?.length === 0 && <Table.Tr><Table.Td colSpan={7}><Text ta="center" c="dimmed">No hay reglas configuradas.</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Editar Regla" : "Nueva Regla"} size="lg">
        <Stack gap="md">
          <TextInput label="Nombre" placeholder="Ej. Ignorar códigos de peso" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          
          <Group grow>
            <Select label="Tipo de coincidencia" data={[{value: 'EXACT', label: 'Exacto'}, {value: 'PREFIX', label: 'Prefijo'}, {value: 'REGEX', label: 'Regex'}, {value: 'JSON_PATH', label: 'JSON Path'}, {value: 'URL_PATTERN', label: 'Patrón URL'}]} value={form.matchType} onChange={(v) => setForm({ ...form, matchType: v || 'EXACT' })} />
            <Select label="Destino" data={[{value: 'PRODUCT', label: 'Producto'}, {value: 'VEHICLE', label: 'Vehículo'}, {value: 'LOCATION', label: 'Ubicación'}, {value: 'IGNORE', label: 'Ignorar'}]} value={form.targetKind} onChange={(v) => setForm({ ...form, targetKind: v || 'IGNORE' })} />
          </Group>

          <TextInput label="Patrón" placeholder="Ej. PESO* o ^[A-Z]{3}$" value={form.pattern} onChange={(e) => setForm({ ...form, pattern: e.target.value })} required />
          <TextInput label="Extracción (Opcional)" placeholder="Ej. Grupo regex o ruta JSON ($.sku)" value={form.extraction} onChange={(e) => setForm({ ...form, extraction: e.target.value })} />
          
          <Group grow>
            <NumberInput label="Orden" value={form.order} onChange={(v) => setForm({ ...form, order: v as number })} />
            <Switch label="Activa" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.currentTarget.checked })} mt="md" />
          </Group>

          <Card withBorder p="md" bg="gray.0">
            <Text fw={500} mb="sm" size="sm">Probar regla</Text>
            <TextInput placeholder="Valor de prueba (ej. PESO12345)" value={testValue} onChange={(e) => setTestValue(e.target.value)} />
            <Button mt="sm" variant="light" leftSection={<IconFlask size={14} />} onClick={handleTest} loading={testMut.isPending}>
              Probar
            </Button>
            {testMut.data && (
              <Alert mt="sm" color={testMut.data.matches ? 'green' : 'red'} title={testMut.data.matches ? 'Coincidencia exitosa' : 'No coincide'}>
                {testMut.data.extractedValue && <Text size="xs">Valor extraído: <Code>{testMut.data.extractedValue}</Code></Text>}
              </Alert>
            )}
            {testMut.isError && (
              <Alert mt="sm" color="red" title="Error de validación">
                <Text size="xs">La regex es inválida o el servidor rechazó la prueba.</Text>
              </Alert>
            )}
          </Card>

          <Button onClick={handleSubmit} loading={createMut.isPending || updateMut.isPending}>
            Guardar Regla
          </Button>
        </Stack>
      </Modal>
    </div>
  );
}