import { createTheme, Badge, Modal, Popover, Table, Button, NavLink } from '@mantine/core';
import type { MantineColorsTuple } from '@mantine/core';

// Tema central de la app web. Todos los ajustes visuales globales
// (color primario, radios, fuentes, sombras, defaults de componentes) viven aquí.

// Azul sobrio de marca. También se asigna a `indigo` para que los componentes
// que ya usan color="indigo" (StatCard, ActionIcon, etc.) tomen el nuevo tono
// sin tener que editar cada página.
const brand: MantineColorsTuple = [
  '#EFF4FE',
  '#DFE9FC',
  '#BFD3F9',
  '#9BB9F5',
  '#789FF0',
  '#5C8AEA',
  '#3F70E0',
  '#3059C2',
  '#2848A0',
  '#1F387D',
];

// Grises ligeramente fríos (modo claro). gray-3/4 se usan como bordes.
const gray: MantineColorsTuple = [
  '#F6F7F9',
  '#EEF0F3',
  '#E6E9ED',
  '#DEE2E7',
  '#D2D7DE',
  '#A3ABB7',
  '#6C7482',
  '#5B6370',
  '#3D4350',
  '#262B35',
];

// Modo oscuro: grafito neutro. dark-7 = barra lateral/encabezado,
// dark-6 = tarjetas, dark-4 = bordes, dark-2 = texto secundario.
const dark: MantineColorsTuple = [
  '#D5D9E0',
  '#B4BAC5',
  '#8E96A3',
  '#6B7380',
  '#2E343E',
  '#242A32',
  '#1B1F26',
  '#14171C',
  '#0F1115',
  '#0A0B0E',
];

const FONT = "'IBM Plex Sans', system-ui, 'Segoe UI', Roboto, sans-serif";

export const theme = createTheme({
  primaryColor: 'brand',
  primaryShade: { light: 6, dark: 5 },
  colors: { brand, indigo: brand, gray, dark },
  black: '#1B1F27',

  defaultRadius: 'md',
  radius: { xs: '4px', sm: '6px', md: '10px', lg: '14px', xl: '20px' },

  fontFamily: FONT,
  fontFamilyMonospace: "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  headings: {
    fontFamily: FONT,
    fontWeight: '600',
    sizes: {
      h1: { fontSize: '2rem', lineHeight: '1.25' },
      h2: { fontSize: '1.5rem', lineHeight: '1.3' },
      h3: { fontSize: '1.25rem', lineHeight: '1.35' },
      h4: { fontSize: '1rem', lineHeight: '1.4' },
      h5: { fontSize: '0.9375rem', lineHeight: '1.4' },
      h6: { fontSize: '0.875rem', lineHeight: '1.4' },
    },
  },

  // Sombras muy discretas: la separación la dan los bordes, no la sombra.
  shadows: {
    xs: '0 1px 1px rgba(16, 24, 40, 0.04)',
    sm: '0 1px 2px rgba(16, 24, 40, 0.05)',
    md: '0 6px 16px -4px rgba(16, 24, 40, 0.14)',
    lg: '0 12px 28px -8px rgba(16, 24, 40, 0.2)',
    xl: '0 20px 40px -12px rgba(16, 24, 40, 0.24)',
  },

  components: {
    Button: Button.extend({
      defaultProps: { fw: 500 },
    }),
    // Etiquetas en minúsculas/normal (Mantine las pone en mayúsculas por defecto).
    Badge: Badge.extend({
      defaultProps: { radius: 'sm' },
      styles: { root: { textTransform: 'none', fontWeight: 500, letterSpacing: 0 } },
    }),
    Modal: Modal.extend({
      defaultProps: {
        centered: true,
        radius: 'lg',
        overlayProps: { backgroundOpacity: 0.45, blur: 2 },
      },
      styles: { title: { fontWeight: 600 } },
    }),
    Popover: Popover.extend({
      defaultProps: { radius: 'md', shadow: 'md' },
    }),
    // Tablas sin rayas: filas separadas por línea y resaltado suave al pasar el cursor.
    Table: Table.extend({
      defaultProps: {
        stripedColor: 'transparent',
        highlightOnHoverColor: 'var(--app-hover)',
        verticalSpacing: 'sm',
        horizontalSpacing: 'md',
      },
    }),
    NavLink: NavLink.extend({
      defaultProps: { childrenOffset: 8 },
    }),
  },
});
