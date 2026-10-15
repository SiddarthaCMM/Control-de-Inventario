import { Card, Group, Switch, Text, Stack, rem } from '@mantine/core';
import { IconSun, IconMoon } from '@tabler/icons-react';
import { useMantineColorScheme } from '@mantine/core';
import { type MouseEvent } from 'react';
import PageHeader from '@/shared/ui/PageHeader';
import { animateColorSchemeChange, toggleOriginFromEvent } from '@/shared/ui/theme-transition';

export default function SettingsPage() {
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const dark = colorScheme === 'dark';

  const handleToggle = (e: MouseEvent<HTMLInputElement>) => {
    const next = dark ? 'light' : 'dark';
    const { x, y } = toggleOriginFromEvent(e);
    animateColorSchemeChange(() => setColorScheme(next), x, y);
  };

  const sunIcon = <IconSun style={{ width: rem(16), height: rem(16) }} />;
  const moonIcon = <IconMoon style={{ width: rem(16), height: rem(16) }} />;

  return (
    <div>
      <PageHeader
        title="Configuración"
        description="Ajustes globales de la aplicación."
      />

      <Card shadow="sm" padding="lg" radius="md" withBorder style={{ maxWidth: 560 }}>
        <Stack gap="md">
          <Group justify="space-between" align="center">
            <div>
              <Text fw={500}>Modo oscuro</Text>
              <Text size="sm" c="dimmed">
                {dark ? 'Tema oscuro activado' : 'Tema claro activado'}
              </Text>
            </div>
            <Switch
              size="lg"
              checked={dark}
              onClick={handleToggle}
              onChange={() => {}}
              thumbIcon={dark ? moonIcon : sunIcon}
              aria-label="Cambiar entre modo claro y oscuro"
            />
          </Group>
          <Text size="xs" c="dimmed">
            Tu preferencia se guarda en este navegador.
          </Text>
        </Stack>
      </Card>
    </div>
  );
}
