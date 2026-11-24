import { useRoutes } from 'react-router-dom';
import { routes } from './routes';

// El ancho máximo del contenido ahora lo controla AppLayout (dentro del AppShell),
// así el login y el layout ocupan todo el viewport.
export default function App() {
  const elements = useRoutes(routes);
  return <>{elements}</>;
}
