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
    <Card shadow="sm" padding="lg" radius="md" withBorder>
      <Group justify="space-between" mb="xs">
        <Text fw={500} size="sm" c="dimmed">
          {label}
        </Text>
        <ThemeIcon color={iconColor} variant="light" size="lg" radius="md">
          {icon}
        </ThemeIcon>
      </Group>
      <Text fw={700} size="xl" c={valueColor}>
        {value}
      </Text>
    </Card>
  );
}
