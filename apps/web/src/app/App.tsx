import { Container, Text, Stack, Title } from '@mantine/core';
import { useRoutes } from 'react-router-dom';
import { routes } from './routes';

export default function App() {
  const elements = useRoutes(routes);

  return (
    <Container size="xl" py="xl">
      {elements}
    </Container>
  );
}