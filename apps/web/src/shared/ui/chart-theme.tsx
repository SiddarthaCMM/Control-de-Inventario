import type { CSSProperties } from 'react';

// Props compartidas para que los gráficos Recharts se lean bien
// tanto en modo claro como en modo oscuro (usan variables Mantine).
export const chartTickStyle = {
  fill: 'var(--mantine-color-dimmed)',
  fontSize: 12,
};

export const chartAxisLineStyle = {
  stroke: 'var(--mantine-color-default-border)',
};

export const chartTooltipProps = {
  contentStyle: {
    backgroundColor: 'var(--mantine-color-body)',
    border: '1px solid var(--mantine-color-default-border)',
    borderRadius: 'var(--mantine-default-radius)',
    fontSize: 13,
  } as CSSProperties,
  labelStyle: { color: 'var(--mantine-color-text)' } as CSSProperties,
  itemStyle: { color: 'var(--mantine-color-text)' } as CSSProperties,
};

export function ChartLegendText({ value }: { value?: string | number }) {
  return (
    <span style={{ color: 'var(--mantine-color-text)', fontSize: 13 }}>{value}</span>
  );
}
