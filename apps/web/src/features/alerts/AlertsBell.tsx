import { Indicator, Popover, Stack, Text, Button, Loader, Center, Group, ScrollArea, Badge } from '@mantine/core';
import { IconBell } from '@tabler/icons-react'; // <-- Importado desde tabler
import { useUnreadAlertsCount, useAlerts, useMarkAsRead } from './useAlerts';

export default function AlertsBell() {
  const { data: count } = useUnreadAlertsCount();
  const { data: alerts, isLoading } = useAlerts(false); // Solo no leídas para la campana
  const markReadMut = useMarkAsRead();

  const getAlertColor = (type: string) => {
    if (type === 'LOW_STOCK') return 'red';
    if (type === 'DEVICE_REQUEST_PENDING') return 'blue';
    if (type === 'WARRANTY_CLAIM_OPENED') return 'orange';
    if (type === 'UNKNOWN_CODE') return 'gray';
    return 'gray';
  };

  const hasUnread = !!count && count > 0;

  return (
    <Popover width={350} position="bottom-end" shadow="md" withArrow>
      <Popover.Target>
        <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}>
          <Indicator color="red" size={16} label={count || 0} processing={hasUnread} disabled={!hasUnread}>
            <IconBell size={20} />
          </Indicator>
        </button>
      </Popover.Target>
      <Popover.Dropdown>
        <Text fw={700} mb="sm">Notificaciones</Text>
        {isLoading ? <Center><Loader size="sm" /></Center> : (
          <ScrollArea.Autosize mah={300} type="scroll" offsetScrollbars>
            <Stack gap="xs">
              {alerts && alerts.length === 0 && <Text size="sm" c="dimmed">No hay notificaciones nuevas.</Text>}
              {alerts?.map(alert => (
                <Group key={alert.id} align="flex-start" justify="space-between" style={{ borderBottom: '1px solid var(--mantine-color-default-border)', paddingBottom: 4 }}>
                  <Stack gap={2}>
                    <Badge size="xs" variant="light" color={getAlertColor(alert.type)}>{alert.type.replace(/_/g, ' ')}</Badge>
                    <Text size="xs">{alert.message}</Text>
                    <Text size="10px" c="dimmed">{new Date(alert.createdAt).toLocaleString()}</Text>
                  </Stack>
                  <Button size="compact-xs" variant="light" onClick={() => markReadMut.mutate(alert.id)}>Leer</Button>
                </Group>
              ))}
            </Stack>
          </ScrollArea.Autosize>
        )}
      </Popover.Dropdown>
    </Popover>
  );
}