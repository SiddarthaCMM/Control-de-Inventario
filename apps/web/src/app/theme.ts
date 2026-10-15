import { createTheme } from '@mantine/core';

// Tema central de la app web. Todos los ajustes visuales globales
// (color primario, radios, fuentes) viven aquí.
export const theme = createTheme({
  primaryColor: 'indigo',
  defaultRadius: 'md',
  fontFamily: "system-ui, 'Segoe UI', Roboto, sans-serif",
  headings: {
    fontFamily: "system-ui, 'Segoe UI', Roboto, sans-serif",
    fontWeight: '600',
  },
});
