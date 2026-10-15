import { useState } from 'react';
import { Card, Title, Stack, Select, SegmentedControl, NumberInput, TextInput, Button, Text, Group, Alert } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import { v4 as uuidv4 } from 'uuid';
import { useCreateMovement } from './useMovements';
import { searchProductsForMovement } from './movements.service';
import { Product } from '@/features/products/products.service';

export default function MovementFormPage() {
  const mutation = useCreateMovement();
  
  const [idempotencyKey, setIdempotencyKey] = useState(uuidv4());
  const [type, setType] = useState('ENTRY');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedProductData, setSelectedProductData] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState<number | ''>(1);
  const [reason, setReason] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchData, setSearchData] = useState<{ value: string; label: string; product: Product }[]>([]);

  const handleSearch = async (query: string) => {
    if (query.length < 2) return;
    setSearchLoading(true);
    const results = await searchProductsForMovement(query);
    setSearchData(results.map(p => ({
      value: p.id,
      label: `${p.name} (SKU: ${p.sku})`,
      product: p
    })));
    setSearchLoading(false);
  };

  const currentStock = selectedProductData?.stock?.reduce((sum, s) => sum + s.quantity, 0) || 0;
  const isExitInvalid = type === 'EXIT' && typeof quantity === 'number' && quantity > currentStock;

  const handleSubmit = () => {
    if (!selectedProductId || !quantity || quantity <= 0) return;
    
    mutation.mutate({
      payload: {
        productId: selectedProductId,
        type,
        quantity,
        reason: reason || undefined
      },
      idempotencyKey
    }, {
      onSuccess: () => {
        // Limpiar formulario y generar nueva llave de idempotencia para el próximo movimiento
        setSelectedProductId(null);
        setSelectedProductData(null);
        setQuantity(1);
        setReason('');
        setIdempotencyKey(uuidv4());
      }
    });
  };

  return (
    <div>
      <Title order={2} mb="md">Registrar Movimiento</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder style={{ maxWidth: 600 }}>
        <Stack gap="md">
          <SegmentedControl
            value={type}
            onChange={setType}
            data={[
              { label: 'Entrada', value: 'ENTRY' },
              { label: 'Salida', value: 'EXIT' },
            ]}
            fullWidth
            color={type === 'ENTRY' ? 'blue' : 'red'}
          />

          <Select
            label="Buscar Producto"
            placeholder="Escribe nombre o SKU..."
            searchable
            clearable
            nothingFoundMessage="No se encontraron productos"
            searchValue={undefined}
            onSearchChange={handleSearch}
            loading={searchLoading}
            data={searchData}
            value={selectedProductId}
            onChange={(val) => {
              setSelectedProductId(val);
              const selected = searchData.find(d => d.value === val);
              setSelectedProductData(selected?.product || null);
            }}
          />

          {selectedProductData && (
            <Alert icon={<IconAlertCircle size="1rem" />} color="blue" variant="light">
              Stock actual: <strong>{currentStock}</strong> unidades.
            </Alert>
          )}

          <NumberInput
            label="Cantidad"
            placeholder="Ej. 5"
            min={1}
            value={quantity}
            onChange={(val) => setQuantity(val as number)}
            required
            error={isExitInvalid ? `Solo hay ${currentStock} unidades disponibles.` : null}
          />

          <TextInput
            label="Motivo (Opcional)"
            placeholder="Ej. Compra a proveedor / Merma por daño"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />

          {isExitInvalid && (
            <Text c="red" size="sm">
              Advertencia: Estás intentando sacar más unidades de las disponibles. El servidor rechazará la operación.
            </Text>
          )}

          <Group justify="flex-end">
            <Button 
              onClick={handleSubmit} 
              loading={mutation.isPending}
              disabled={!selectedProductId || !quantity || quantity <= 0 || isExitInvalid}
              color={type === 'ENTRY' ? 'blue' : 'red'}
            >
              Registrar {type === 'ENTRY' ? 'Entrada' : 'Salida'}
            </Button>
          </Group>
        </Stack>
      </Card>
    </div>
  );
}