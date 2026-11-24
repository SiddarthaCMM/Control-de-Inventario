import { Card, Group, Text, ThemeIcon } from '@mantine/core';
import { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  iconColor?: string;
  valueColor?: string;
}

// Tarjeta de estadística estándar para dashboards y resúmenes.
export default function StatCard({ label, value, icon, iconColor = 'indigo', valueColor }: StatCardProps) {
  return (
    <Card shadow="sm" padding="lg" withBorder>
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <div>
          <Text fw={500} size="sm" c="dimmed">
            {label}
          </Text>
          <Text fz={30} fw={600} lh={1.15} mt={6} c={valueColor} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {value}
          </Text>
        </div>
        <ThemeIcon color={iconColor} variant="light" size={38} radius="md">
          {icon}
        </ThemeIcon>
      </Group>
    </Card>
  );
}
