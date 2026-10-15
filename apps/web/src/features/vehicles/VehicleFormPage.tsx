import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Title, Stack, TextInput, NumberInput, Button, Group } from '@mantine/core';
import { useCreateVehicle } from './useVehicles';

export default function VehicleFormPage() {
  const navigate = useNavigate();
  const mutation = useCreateVehicle();
  
  const [vin, setVin] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState<number | ''>(2024);
  const [color, setColor] = useState('');

  const vinRegex = /^[A-HJ-NPR-Z0-9]{17}$/;
  const isVinValid = vinRegex.test(vin.toUpperCase());

  const handleSubmit = () => {
    if (!isVinValid || !brand || !model || !year) return;
    mutation.mutate({ vin: vin.toUpperCase(), brand, model, year: Number(year), color }, {
      onSuccess: () => navigate('/vehicles')
    });
  };

  return (
    <div>
      <Title order={2} mb="md">Registrar Nueva Motocicleta</Title>
      <Card shadow="sm" padding="lg" radius="md" withBorder style={{ maxWidth: 600 }}>
        <Stack gap="md">
          <TextInput
            label="VIN (17 caracteres)"
            placeholder="Ej. 3MZRF00A9N0000001"
            value={vin}
            onChange={(e) => setVin(e.target.value.toUpperCase())}
            error={vin.length > 0 && !isVinValid ? 'VIN inválido. Debe tener 17 caracteres alfanuméricos sin I, O, ni Q.' : null}
            required
          />
          <TextInput label="Marca" value={brand} onChange={(e) => setBrand(e.target.value)} required />
          <TextInput label="Modelo" value={model} onChange={(e) => setModel(e.target.value)} required />
          <NumberInput label="Año" value={year} onChange={(val) => setYear(val as number)} min={1990} max={2030} required />
          <TextInput label="Color (Opcional)" value={color} onChange={(e) => setColor(e.target.value)} />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => navigate('/vehicles')}>Cancelar</Button>
            <Button onClick={handleSubmit} loading={mutation.isPending} disabled={!isVinValid}>
              Guardar
            </Button>
          </Group>
        </Stack>
      </Card>
    </div>
  );
}