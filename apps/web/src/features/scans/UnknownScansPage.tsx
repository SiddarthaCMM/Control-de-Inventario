import { useState } from 'react';
import { Card, Table, Group, Title, Badge, Text, Button, Modal, Select, Loader, Center, Stack, Alert } from '@mantine/core';
import { IconLink, IconBan } from '@tabler/icons-react';
import { useUnknownScans, useClassifyScan } from './useScans';
import { searchProductsForScan } from './scans.service';

export default function UnknownScansPage() {
  const { data: scans, isLoading } = useUnknownScans();
  const classifyMut = useClassifyScan();

  const [linkModal, setLinkModal] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchData, setSearchData] = useState<{ value: string; label: string }[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) return;
    setSearchLoading(true);
    const results = await searchProductsForScan(query);
    setSearchData(results.map(p => ({ value: p.id, label: `${p.name} (SKU: ${p.sku})` })));
    setSearchLoading(false);
  };

  const handleConfirmLink = () => {
    if (!linkModal || !selectedProductId) return;
    classifyMut.mutate({ id: linkModal, payload: { action: 'LINK_TO_PRODUCT', productId: selectedProductId } }, {
      onSuccess: () => {
        setLinkModal(null);
        setSelectedProductId(null);
        setSearchQuery('');
        setSearchData([]);
      }
    });
  };

  const handleIgnore = (id: string) => {
    classifyMut.mutate({ id, payload: { action: 'IGNORE' } });
  };

  if (isLoading) return <Center h={300}><Loader /></Center>;

  return (
    <div>
      <Title order={2} mb="md">Bandeja de Códigos Desconocidos</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder>
        {scans && scans.length === 0 ? (
          <Alert color="indigo" variant="light">
            No hay códigos pendientes de clasificación. ¡Todo está en orden!
          </Alert>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Código Escaneado</Table.Th>
                <Table.Th>Formato</Table.Th>
                <Table.Th>Fecha</Table.Th>
                <Table.Th>Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {scans?.map((scan) => (
                <Table.Tr key={scan.id}>
                  <Table.Td style={{ fontFamily: 'monospace' }}>{scan.rawValue}</Table.Td>
                  <Table.Td><Badge variant="light">{scan.format || 'N/A'}</Badge></Table.Td>
                  <Table.Td>{new Date(scan.createdAt).toLocaleString()}</Table.Td>
                  <Table.Td>
                    <Group gap="xs">
                      <Button 
                        size="xs" 
                        variant="light" 
                        color="indigo" 
                        leftSection={<IconLink size={14} />}
                        onClick={() => setLinkModal(scan.id)}
                      >
                        Vincular
                      </Button>
                      <Button 
                        size="xs" 
                        variant="light" 
                        color="red" 
                        leftSection={<IconBan size={14} />}
                        onClick={() => handleIgnore(scan.id)}
                        loading={classifyMut.isPending && classifyMut.variables?.id === scan.id && classifyMut.variables?.payload?.action === 'IGNORE'}
                      >
                        Ignorar
                      </Button>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      {/* Modal para Vincular */}
      <Modal opened={!!linkModal} onClose={() => setLinkModal(null)} title="Vincular a Producto Existente">
        <Stack gap="md">
          <Text size="sm" c="dimmed">Busca el producto al que pertenece este código:</Text>
          <Select
            searchable
            clearable
            nothingFoundMessage="No se encontraron productos"
            searchValue={searchQuery}
            onSearchChange={handleSearch}
            loading={searchLoading}
            data={searchData}
            value={selectedProductId}
            onChange={setSelectedProductId}
            placeholder="Escribe nombre o SKU..."
          />
          <Button onClick={handleConfirmLink} disabled={!selectedProductId} loading={classifyMut.isPending}>
            Confirmar Vínculo
          </Button>
        </Stack>
      </Modal>
    </div>
  );
}