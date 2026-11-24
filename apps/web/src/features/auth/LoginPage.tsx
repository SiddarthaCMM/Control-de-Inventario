import { useState } from 'react';
import { Card, TextInput, PasswordInput, Button, Title, Stack, Alert, Center, ThemeIcon, Text } from '@mantine/core';
import { IconAlertCircle, IconPackage } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { apiClient, handleApiError } from '@/shared/api/api-client';
import { useAuthStore } from './authStore';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@prueba.com');
  const [password, setPassword] = useState('12345678');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.post('/auth/login', { email, password });
      setAuth(response.data.accessToken, response.data.user);
      navigate('/');
    } catch (err) {
      const apiError = handleApiError(err);
      setError(apiError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Center mih="100vh" px="md">
      <Stack gap="lg" w="100%" maw={400}>
        <Stack gap="sm" align="center">
          <ThemeIcon size={44} radius="md" variant="filled">
            <IconPackage size={24} stroke={1.7} />
          </ThemeIcon>
          <Stack gap={2} align="center">
            <Title order={2}>Iniciar Sesión</Title>
            <Text size="sm" c="dimmed">
              Refaccionaria Inventario
            </Text>
          </Stack>
        </Stack>

        <Card shadow="sm" padding="xl" withBorder>
          {error && (
            <Alert icon={<IconAlertCircle size="1rem" />} color="red" variant="light" mb="md">
              {error}
            </Alert>
          )}

          <form onSubmit={handleLogin}>
            <Stack gap="md">
              <TextInput
                label="Correo electrónico"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <PasswordInput
                label="Contraseña"
                placeholder="Tu contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Button type="submit" loading={loading} fullWidth>
                Entrar
              </Button>
            </Stack>
          </form>
        </Card>
      </Stack>
    </Center>
  );
}
