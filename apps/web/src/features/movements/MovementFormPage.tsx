import { useState } from 'react';
import { Card, Title, Stack, Select, SegmentedControl, NumberInput, TextInput, Button, Group, Alert } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import { v4 as uuidv4 } from 'uuid';
import { useCreateMovement, useAdjustStock, useTransferStock, useLocations } from './useMovements';
import { searchProductsForMovement } from './movements.service';
import { Product } from '@/features/products/products.service';

export default function MovementFormPage() {
  const [mode, setMode] = useState('NORMAL');
  const [idempotencyKey, setIdempotencyKey] = useState(uuidv4());
  
  // Normal state
  const [type, setType] = useState('ENTRY');
  
  // Common state
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedProductData, setSelectedProductData] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState<number | ''>(1);
  const [reason, setReason] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchData, setSearchData] = useState<{ value: string; label: string; product: Product }[]>([]);

  // Adjust state
  const [adjustType, setAdjustType] = useState('DELTA');
  const [adjustValue, setAdjustValue] = useState<number | ''>(0);

  // Transfer state
  const [fromLocationId, setFromLocationId] = useState<string | null>(null);
  const [toLocationId, setToLocationId] = useState<string | null>(null);

  const normalMut = useCreateMovement();
  const adjustMut = useAdjustStock();
  const transferMut = useTransferStock();
  const { data: locations } = useLocations();

  const handleSearch = async (query: string) => {
    if (query.length < 2) return;
    setSearchLoading(true);
    const results = await searchProductsForMovement(query);
    setSearchData(results.map(p => ({ value: p.id, label: `${p.name} (SKU: ${p.sku})`, product: p })));
    setSearchLoading(false);
  };

  const currentStock = selectedProductData?.stock?.reduce((sum, s) => sum + s.quantity, 0) || 0;

  const resetForm = () => {
    setSelectedProductId(null);
    setSelectedProductData(null);
    setQuantity(1);
    setReason('');
    setAdjustValue(0);
    setFromLocationId(null);
    setToLocationId(null);
    setIdempotencyKey(uuidv4());
  };

  const handleSubmit = () => {
    if (!selectedProductId) return;

    if (mode === 'NORMAL') {
      if (!quantity || quantity <= 0) return;
      normalMut.mutate({ payload: { productId: selectedProductId, type, quantity, reason }, idempotencyKey }, { onSuccess: resetForm });
    } 
    else if (mode === 'ADJUSTMENT') {
      if (!reason) return; // Motivo obligatorio
      const payload: any = { productId: selectedProductId, reason };
      if (adjustType === 'DELTA') payload.delta = Number(adjustValue);
      else payload.newQuantity = Number(adjustValue);
      
      adjustMut.mutate({ payload, idempotencyKey }, { onSuccess: resetForm });
    } 
    else if (mode === 'TRANSFER') {
      if (!fromLocationId || !toLocationId || !quantity || quantity <= 0) return;
      transferMut.mutate({ 
        payload: { productId: selectedProductId, fromLocationId, toLocationId, quantity, reason }, 
        idempotencyKey 
      }, { onSuccess: resetForm });
    }
  };

  const isDisabled = 
    !selectedProductId || 
    (mode === 'NORMAL' && (!quantity || quantity <= 0)) ||
    (mode === 'ADJUSTMENT' && !reason) ||
    (mode === 'TRANSFER' && (!fromLocationId || !toLocationId || !quantity || quantity <= 0));

  return (
    <div>
      <Title order={2} mb="md">Registrar Movimiento</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder style={{ maxWidth: 600 }}>
        <Stack gap="md">
          <SegmentedControl
            value={mode}
            onChange={setMode}
            data={[
              { label: 'Entrada/Salida', value: 'NORMAL' },
              { label: 'Ajuste', value: 'ADJUSTMENT' },
              { label: 'Transferencia', value: 'TRANSFER' },
            ]}
            fullWidth
            color="indigo"
          />

          <Select
            label="Buscar Producto"
            placeholder="Escribe nombre o SKU..."
            searchable
            clearable
            nothingFoundMessage="No se encontraron productos"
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

          {selectedProductData && mode !== 'TRANSFER' && (
            <Alert icon={<IconAlertCircle size="1rem" />} color="indigo" variant="light">
              Stock actual total: <strong>{currentStock}</strong> unidades.
            </Alert>
          )}

          {mode === 'NORMAL' && (
            <>
              <SegmentedControl
                value={type}
                onChange={setType}
                data={[{ label: 'Entrada', value: 'ENTRY' }, { label: 'Salida', value: 'EXIT' }]}
                fullWidth
                color={type === 'ENTRY' ? 'blue' : 'red'}
              />
              <NumberInput label="Cantidad" min={1} value={quantity} onChange={(val) => setQuantity(val as number)} />
              <TextInput label="Motivo (Opcional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            </>
          )}

          {mode === 'ADJUSTMENT' && (
            <>
              <SegmentedControl
                value={adjustType}
                onChange={setAdjustType}
                data={[{ label: 'Sumar/Restar (Delta)', value: 'DELTA' }, { label: 'Fijar Cantidad Exacta', value: 'NEW_QTY' }]}
                fullWidth
                color="orange"
              />
              <NumberInput 
                label={adjustType === 'DELTA' ? 'Cantidad a sumar (positivo) o restar (negativo)' : 'Cantidad exacta final'} 
                value={adjustValue} 
                onChange={(val) => setAdjustValue(val as number)} 
              />
              <TextInput label="Motivo (Obligatorio)" placeholder="Ej. Merma por daño" value={reason} onChange={(e) => setReason(e.target.value)} required />
            </>
          )}

          {mode === 'TRANSFER' && (
            <>
              <Select
                label="Ubicación Origen"
                placeholder="Selecciona de dónde sale"
                data={locations?.map(l => ({ value: l.id, label: l.name })) || []}
                value={fromLocationId}
                onChange={setFromLocationId}
              />
              <Select
                label="Ubicación Destino"
                placeholder="Selecciona a dónde entra"
                data={locations?.map(l => ({ value: l.id, label: l.name })) || []}
                value={toLocationId}
                onChange={setToLocationId}
              />
              <NumberInput label="Cantidad a transferir" min={1} value={quantity} onChange={(val) => setQuantity(val as number)} />
              <TextInput label="Motivo (Opcional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            </>
          )}

          <Group justify="flex-end">
            <Button 
              onClick={handleSubmit} 
              loading={normalMut.isPending || adjustMut.isPending || transferMut.isPending}
              disabled={isDisabled}
              color={mode === 'NORMAL' ? (type === 'ENTRY' ? 'blue' : 'red') : mode === 'ADJUSTMENT' ? 'orange' : 'teal'}
            >
              Registrar {mode === 'NORMAL' ? type === 'ENTRY' ? 'Entrada' : 'Salida' : mode === 'ADJUSTMENT' ? 'Ajuste' : 'Transferencia'}
            </Button>
          </Group>
        </Stack>
      </Card>
    </div>
  );
}