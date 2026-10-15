// Cambio de esquema de color con animación de revelado circular
// (View Transitions API) desde el punto donde el usuario hizo clic.
// En navegadores sin soporte cae a un cambio instantáneo.

export function animateColorSchemeChange(update: () => void, x: number, y: number) {
  const root = document.documentElement;
  root.style.setProperty('--theme-toggle-x', `${x}px`);
  root.style.setProperty('--theme-toggle-y', `${y}px`);

  if (typeof document.startViewTransition === 'function') {
    document.startViewTransition(update);
  } else {
    update();
  }
}

// Coordenadas del clic (o centro del elemento si fue por teclado).
export function toggleOriginFromEvent(e: { clientX: number; clientY: number; currentTarget: EventTarget | null }) {
  if (e.clientX !== 0 || e.clientY !== 0) {
    return { x: e.clientX, y: e.clientY };
  }
  const el = e.currentTarget as HTMLElement | null;
  if (el) {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  return { x: window.innerWidth - 60, y: 60 };
}
