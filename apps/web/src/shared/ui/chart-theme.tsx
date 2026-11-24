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
    borderRadius: 'var(--mantine-radius-md)',
    boxShadow: 'var(--mantine-shadow-md)',
    fontSize: 13,
  } as CSSProperties,
  labelStyle: { color: 'var(--mantine-color-text)' } as CSSProperties,
  itemStyle: { color: 'var(--mantine-color-text)' } as CSSProperties,
};

// Colores de series: tonos medios que contrastan bien en claro y oscuro.
export const chartColors = {
  primary: '#4A7BE8',
  secondary: '#2BA6A0',
};

export const chartPalette = [
  '#4A7BE8',
  '#2BA6A0',
  '#E0A32E',
  '#D9604C',
  '#7C6BD6',
  '#4FA36A',
  '#8A93A3',
  '#C76FA0',
  '#5B8DB8',
];

export function ChartLegendText({ value }: { value?: string | number }) {
  return (
    <span style={{ color: 'var(--mantine-color-text)', fontSize: 13 }}>{value}</span>
  );
}
