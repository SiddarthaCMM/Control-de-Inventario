import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Title, Stack, Group, Button, Text, Select, Loader, Center, Image } from '@mantine/core';
import { IconArrowLeft, IconPrinter, IconDownload } from '@tabler/icons-react';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import { useProduct } from './useProducts';

export default function ProductLabelsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: product, isLoading } = useProduct(id!);

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState('');
  const barcodeRef = useRef<HTMLCanvasElement>(null);

  // Generar las imágenes cuando el producto o el código seleccionado cambien
  useEffect(() => {
    if (product && product.codes.length > 0) {
      const codeValue = selectedCode || product.codes[0].value;
      
      // Generar QR
      QRCode.toDataURL(codeValue, { width: 250, margin: 1 })
        .then(url => setQrUrl(url))
        .catch(err => console.error(err));

      // Generar Código de Barras (Code128)
      try {
        if (barcodeRef.current) {
          JsBarcode(barcodeRef.current, codeValue, {
            format: "CODE128",
            width: 2,
            height: 100,
            displayValue: true,
            fontSize: 16,
            margin: 10
          });
        }
      } catch (e) {
        console.error("Error generating barcode", e);
      }
    }
  }, [product, selectedCode]);

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=600,height=600');
    if (!printWindow || !product) return;

    const codeValue = selectedCode || product.codes[0]?.value;
    const barcodeImg = barcodeRef.current?.toDataURL();

    printWindow.document.write(`
      <html>
        <head>
          <title>Imprimir Etiqueta - ${product.name}</title>
          <style>
            body { font-family: sans-serif; text-align: center; padding: 20px; }
            .label-container { border: 1px dashed #ccc; padding: 20px; margin-bottom: 20px; display: inline-block; }
            h2 { margin: 0 0 10px 0; font-size: 18px; }
            p { margin: 5px 0; font-weight: bold; }
            img { margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="label-container">
            <h2>${product.name}</h2>
            <p>SKU: ${product.sku}</p>
            <img src="${qrUrl}" width="200" alt="QR" />
            <br/>
            <img src="${barcodeImg}" alt="Barcode" />
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (isLoading) return <Center h={300}><Loader /></Center>;
  if (!product) return <div>Producto no encontrado</div>;

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Group>
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate(`/products/${product.id}`)}>
            Volver
          </Button>
          <Title order={3}>Etiquetas de {product.name}</Title>
        </Group>
        <Button leftSection={<IconPrinter size={16} />} onClick={handlePrint} disabled={!qrUrl}>
          Imprimir
        </Button>
      </Group>

      <Card shadow="sm" padding="lg" radius="md" withBorder style={{ maxWidth: 500 }}>
        <Stack align="center" gap="md">
          <Select
            label="Selecciona el código a imprimir"
            placeholder="Selecciona un código"
            data={product.codes.map(c => ({ value: c.value, label: `${c.value} (${c.format || 'N/A'})` }))}
            value={selectedCode || product.codes[0]?.value}
            onChange={setSelectedCode}
            w="100%"
          />

          {qrUrl && (
            <div style={{ textAlign: 'center' }}>
              <Text size="sm" c="dimmed" mb="xs">Código QR</Text>
              <Image src={qrUrl} w={200} h={200} alt="QR Code" />
              <a href={qrUrl} download={`qr_${selectedCode}.png`}>
                <Button variant="subtle" size="xs" mt="xs" leftSection={<IconDownload size={14} />}>Descargar PNG</Button>
              </a>
            </div>
          )}

          <div style={{ textAlign: 'center' }}>
            <Text size="sm" c="dimmed" mb="xs">Código de Barras (Code128)</Text>
            <canvas ref={barcodeRef}></canvas>
          </div>
        </Stack>
      </Card>
    </div>
  );
}