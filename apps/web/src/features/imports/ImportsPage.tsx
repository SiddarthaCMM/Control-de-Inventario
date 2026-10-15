import { useState } from 'react';
import { Card, Tabs, FileInput, Button, Group, Title, Select, Alert, Text, Stack, Divider } from '@mantine/core';
import { IconUpload, IconDownload, IconFileSpreadsheet } from '@tabler/icons-react';
import { importData, exportData } from './imports.service';
import { notifications } from '@mantine/notifications';

export default function ImportsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<'products' | 'vehicles'>('products');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleImport = async (mode: 'dry-run' | 'commit') => {
    if (!file) {
      notifications.show({ title: 'Error', message: 'Selecciona un archivo primero', color: 'red' });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await importData(file, type, mode);
      setResult(res);
      if (mode === 'commit' && res.success) {
        notifications.show({ title: 'Éxito', message: `${res.importedCount} registros importados`, color: 'green' });
        setFile(null);
      }
    } catch (error: any) {
      notifications.show({ title: 'Error', message: error.response?.data?.message || 'No se pudo procesar el archivo', color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (exportType: 'products' | 'movements') => {
    try {
      await exportData(exportType);
      notifications.show({ title: 'Descarga iniciada', message: `Exportando ${exportType}...`, color: 'blue' });
    } catch (error) {
      notifications.show({ title: 'Error', message: 'No se pudo exportar', color: 'red' });
    }
  };

  return (
    <div>
      <Title order={2} mb="md">Importación y Exportación</Title>

      <Tabs defaultValue="import">
        <Tabs.List>
          <Tabs.Tab value="import" leftSection={<IconUpload size={14} />}>Importar Datos</Tabs.Tab>
          <Tabs.Tab value="export" leftSection={<IconDownload size={14} />}>Exportar Datos</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="import" pt="md">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Stack gap="md">
              <Select
                label="Tipo de datos a importar"
                value={type}
                onChange={(val) => setType(val as 'products' | 'vehicles')}
                data={[
                  { value: 'products', label: 'Productos' },
                  { value: 'vehicles', label: 'Motocicletas (VIN)' },
                ]}
              />
              
              <FileInput
                label="Archivo CSV o Excel"
                placeholder="Selecciona un archivo .xlsx o .csv"
                value={file}
                onChange={setFile}
                accept=".xlsx,.xls,.csv"
                leftSection={<IconFileSpreadsheet size={18} />} // <-- CAMBIA 'icon' a 'leftSection'
              />

              <Group>
                <Button variant="light" onClick={() => handleImport('dry-run')} loading={loading && true} disabled={!file}>
                  1. Validar (Simulación)
                </Button>
                <Button onClick={() => handleImport('commit')} loading={loading && true} disabled={!file} color="green">
                  2. Confirmar Importación
                </Button>
              </Group>

              {result && (
                <>
                  <Divider my="sm" />
                  <Alert color={result.success ? 'green' : 'red'} title={`Resultado de validación: ${result.validCount || 0} válidos, ${result.errorsCount || 0} errores`}>
                    {result.errors && result.errors.length > 0 ? (
                      <Stack gap="xs" mt="sm">
                        {result.errors.slice(0, 10).map((err: any, i: number) => (
                          <Text key={i} size="sm" c="red">
                            <strong>Fila {err.row}:</strong> {err.error}
                          </Text>
                        ))}
                        {result.errors.length > 10 && <Text size="sm" c="dimmed">...y {result.errors.length - 10} errores más.</Text>}
                      </Stack>
                    ) : (
                      <Text size="sm">No hay errores. Listo para confirmar.</Text>
                    )}
                  </Alert>
                </>
              )}
            </Stack>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="export" pt="md">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Stack gap="md">
              <Text size="sm" c="dimmed">Descarga los datos del sistema en formato Excel (.xlsx).</Text>
              <Group>
                <Button leftSection={<IconDownload size={16} />} onClick={() => handleExport('products')}>
                  Exportar Productos
                </Button>
                <Button leftSection={<IconDownload size={16} />} onClick={() => handleExport('movements')}>
                  Exportar Movimientos
                </Button>
              </Group>
            </Stack>
          </Card>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}