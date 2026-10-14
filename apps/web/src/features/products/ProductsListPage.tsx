import { useState, useCallback } from 'react';
import { Card, Table, TextInput, Select, Group, Pagination, Title, Loader, Center, Badge, Text } from '@mantine/core';
import { useProducts } from './useProducts';
import { Product } from './products.service';
import { debounce } from 'lodash';

export default function ProductsListPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | null>('ACTIVE');

  const { data, isLoading } = useProducts({ q: debouncedSearch, page, limit: 10, status });

  // Debounce para la búsqueda (esperar a que el usuario deje de escribir)
  const handleSearch = useCallback(
    debounce((value: string) => {
      setDebouncedSearch(value);
      setPage(1);
    }, 500),
    []
  );

  const getStockTotal = (product: Product) => {
    return product.stock?.reduce((sum, s) => sum + s.quantity, 0) || 0;
  };

  return (
    <div>
      <Title order={2} mb="md">Productos</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Group justify="space-between" mb="md">
          <TextInput
            placeholder="Buscar por nombre, SKU o código..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              handleSearch(e.target.value);
            }}
            style={{ width: 300 }}
          />
          <Select
            placeholder="Estado"
            value={status}
            onChange={(val) => { setStatus(val); setPage(1); }}
            data={[
              { value: 'ACTIVE', label: 'Activos' },
              { value: 'INACTIVE', label: 'Inactivos' },
              { value: '', label: 'Todos' },
            ]}
            clearable
            style={{ width: 150 }}
          />
        </Group>

        {isLoading ? (
          <Center h={200}><Loader /></Center>
        ) : (
          <>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Nombre</Table.Th>
                  <Table.Th>SKU</Table.Th>
                  <Table.Th>Categoría</Table.Th>
                  <Table.Th>Códigos</Table.Th>
                  <Table.Th>Existencias</Table.Th>
                  <Table.Th>Estado</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data?.data.map((product) => {
                  const stock = getStockTotal(product);
                  return (
                    <Table.Tr key={product.id}>
                      <Table.Td>{product.name}</Table.Td>
                      <Table.Td>{product.sku}</Table.Td>
                      <Table.Td>{product.category?.name || 'Sin categoría'}</Table.Td>
                      <Table.Td>
                        {product.codes?.map(c => (
                          <Badge key={c.id} variant="light" size="sm" mr={4}>{c.value}</Badge>
                        ))}
                      </Table.Td>
                      <Table.Td>
                        <Text c={stock === 0 ? 'red' : stock <= 5 ? 'orange' : 'green'} fw={700}>
                          {stock}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge color={product.status === 'ACTIVE' ? 'green' : 'gray'}>
                          {product.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>

            {data && data.meta.totalPages > 1 && (
              <Group justify="center" mt="md">
                <Pagination 
                  total={data.meta.totalPages} 
                  value={page} // <-- Cambiado de 'page' a 'value'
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