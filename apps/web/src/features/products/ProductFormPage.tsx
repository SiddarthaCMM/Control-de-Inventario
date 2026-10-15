import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Title, Stack, TextInput, NumberInput, Textarea, Select, Button, Group, Divider, MultiSelect } from '@mantine/core';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useForm } from '@mantine/form';
import { useCategories, useProduct, useCreateProduct, useUpdateProduct, useSetCompatibility } from './useProducts';
import { useVehicleModels } from '@/features/catalogs/useCatalogs';
import { ProductInput } from './products.service';

export default function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const { data: categories } = useCategories();
  const { data: productData } = useProduct(id!);
  const { data: vehicleModels } = useVehicleModels();
  
  const createMut = useCreateProduct();
  const updateMut = useUpdateProduct();
  const compatMut = useSetCompatibility();

  const form = useForm<ProductInput & { compatibleModelIds: string[] }>({
    initialValues: {
      sku: '',
      name: '',
      brand: '',
      partNumber: '',
      categoryId: '',
      description: '',
      minStock: 0,
      cost: 0,
      price: 0,
      warrantyMonths: 0,
      codes: [{ value: '', format: 'EAN13', isPrimary: true }],
      compatibleModelIds: [],
    },
    validate: {
      sku: (val) => (val.length < 2 ? 'SKU es requerido' : null),
      name: (val) => (val.length < 2 ? 'Nombre es requerido' : null),
      categoryId: (val) => (val ? null : 'Categoría es requerida'),
    },
  });

  useEffect(() => {
    if (isEdit && productData) {
      // Aquí necesitarías obtener los modelos compatibles actuales del producto.
      // Como la API de productos no los devuelve en el objeto principal, asumimos vacío o lo obtendrías con otra llamada.
      // Para fines del formulario, lo dejamos vacío en edición (el admin lo vuelve a seleccionar si quiere cambiarlo).
      form.setValues({
        sku: productData.sku,
        name: productData.name,
        brand: productData.brand || '',
        partNumber: productData.partNumber || '',
        categoryId: productData.categoryId || productData.category?.id || '',
        description: productData.description || '',
        minStock: productData.minStock || 0,
        cost: productData.cost ? Number(productData.cost) : 0,
        price: productData.price ? Number(productData.price) : 0,
        warrantyMonths: productData.warrantyMonths || 0,
        codes: productData.codes && productData.codes.length > 0 
          ? productData.codes.map((c: any) => ({ value: c.value, format: c.format || 'EAN13', isPrimary: c.kind === 'PRIMARY' })) 
          : [{ value: '', format: 'EAN13', isPrimary: true }],
        compatibleModelIds: [], 
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productData, isEdit]);

  const handleSubmit = (values: any) => {
    const { compatibleModelIds, ...productPayload } = values;
    const cleanedValues = {
      ...productPayload,
      codes: values.codes.filter((c: any) => c.value.trim() !== '')
    };

    if (isEdit) {
      updateMut.mutate({ id: id!, payload: cleanedValues }, {
        onSuccess: () => {
          compatMut.mutate({ productId: id!, modelIds: compatibleModelIds });
          navigate('/products');
        }
      });
    } else {
      createMut.mutate(cleanedValues, {
        onSuccess: (createdProduct) => {
          if (compatibleModelIds.length > 0) {
            compatMut.mutate({ productId: createdProduct.id, modelIds: compatibleModelIds });
          }
          navigate('/products');
        }
      });
    }
  };

  return (
    <div>
      <Title order={2} mb="md">{isEdit ? 'Editar Producto' : 'Nuevo Producto'}</Title>
      
      <Card shadow="sm" padding="lg" radius="md" withBorder style={{ maxWidth: 800 }}>
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="md">
            <TextInput label="SKU" placeholder="Ej. PRD004" required {...form.getInputProps('sku')} />
            <TextInput label="Nombre" placeholder="Ej. Filtro de aire" required {...form.getInputProps('name')} />
            <Group grow>
              <TextInput label="Marca" placeholder="Ej. Yamaha" {...form.getInputProps('brand')} />
              <TextInput label="Número de Parte" placeholder="Ej. YA-123" {...form.getInputProps('partNumber')} />
            </Group>
            <Select 
              label="Categoría" 
              placeholder="Selecciona una categoría" 
              data={categories?.map((c: any) => ({ value: c.id, label: c.name })) || []} 
              required 
              {...form.getInputProps('categoryId')} 
            />
            <Textarea label="Descripción (Opcional)" {...form.getInputProps('description')} />
            
            <Group grow>
              <NumberInput label="Stock Mínimo" {...form.getInputProps('minStock')} />
              <NumberInput label="Costo" decimalScale={2} {...form.getInputProps('cost')} />
              <NumberInput label="Precio" decimalScale={2} {...form.getInputProps('price')} />
            </Group>
            <NumberInput label="Meses de Garantía (Opcional)" {...form.getInputProps('warrantyMonths')} />

            <MultiSelect
              label="Modelos de Moto Compatibles"
              placeholder="Selecciona los modelos compatibles"
              data={vehicleModels?.map(m => ({ value: m.id, label: `${m.brand} ${m.model} (${m.yearFrom || '?'}-${m.yearTo || '?'})` })) || []}
              searchable
              clearable
              {...form.getInputProps('compatibleModelIds')}
            />

            <Divider my="sm" label="Códigos de Barras / QR" labelPosition="center" />
            
            <Stack gap="xs">
              {form.values.codes.map((code, index) => (
                <Group key={index} grow align="flex-end">
                  <TextInput label={index === 0 ? "Valor del código" : ""} placeholder="Ej. 75010001" {...form.getInputProps(`codes.${index}.value`)} />
                  <Select label={index === 0 ? "Formato" : ""} data={[{value: 'EAN13', label: 'EAN-13'}, {value: 'QR', label: 'QR'}, {value: 'CODE128', label: 'Code 128'}]} {...form.getInputProps(`codes.${index}.format`)} />
                  <Select label={index === 0 ? "Tipo" : ""} data={[{value: 'true', label: 'Principal'}, {value: 'false', label: 'Alternativo'}]} value={String(code.isPrimary)} onChange={(val) => form.setFieldValue(`codes.${index}.isPrimary`, val === 'true')} />
                  <Button color="red" variant="light" onClick={() => form.removeListItem('codes', index)} disabled={form.values.codes.length === 1}>
                    <IconTrash size={16} />
                  </Button>
                </Group>
              ))}
              <Button variant="subtle" color="indigo" leftSection={<IconPlus size={14} />} onClick={() => form.insertListItem('codes', { value: '', format: 'EAN13', isPrimary: false })}>
                Agregar otro código
              </Button>
            </Stack>

            <Divider my="md" />
            
            <Group justify="space-between">
              <Button variant="subtle" onClick={() => navigate('/products')}>Cancelar</Button>
              <Button type="submit" loading={createMut.isPending || updateMut.isPending || compatMut.isPending}>
                Guardar Producto
              </Button>
            </Group>
          </Stack>
        </form>
      </Card>
    </div>
  );
}