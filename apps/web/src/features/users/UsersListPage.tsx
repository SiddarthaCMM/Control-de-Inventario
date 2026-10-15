import { useState } from 'react';
import { Card, Table, Group, Title, Button, Badge, Modal, TextInput, PasswordInput, Select, ActionIcon, Tooltip, Stack } from '@mantine/core';
import { IconUserPlus, IconEdit, IconKey, IconLock, IconLockOpen } from '@tabler/icons-react';
import { useUsers, useCreateUser, useUpdateUser, useUpdateUserStatus, useResetPassword } from './useUsers';
import { useAuthStore } from '@/features/auth/authStore';

export default function UsersListPage() {
  const { data: users, isLoading } = useUsers();
  const createUserMut = useCreateUser();
  const updateUserMut = useUpdateUser();
  const updateStatusMut = useUpdateUserStatus();
  const resetPassMut = useResetPassword();

  const currentUser = useAuthStore((state) => state.user);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  
  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('OPERATOR');

  const openCreateModal = () => {
    setEditingUser(null);
    setEmail('');
    setPassword('');
    setRole('OPERATOR');
    setModalOpen(true);
  };

  const openEditModal = (user: any) => {
    setEditingUser(user);
    setEmail(user.email);
    setPassword('');
    setRole(user.role);
    setModalOpen(true);
  };

  const handleSubmit = () => {
    if (editingUser) {
      updateUserMut.mutate({ id: editingUser.id, payload: { email, role } });
    } else {
      createUserMut.mutate({ email, password, role });
    }
    setModalOpen(false);
  };

  const handleToggleStatus = (user: any) => {
    const newStatus = user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    updateStatusMut.mutate({ id: user.id, status: newStatus });
  };

  const handleResetPassword = (user: any) => {
    // En un entorno real, esto abriría un modal para capturar la nueva contraseña.
    // Para simplificar, generamos una temporal o pedimos un prompt.
    const newPass = window.prompt(`Introduce la nueva contraseña para ${user.email}:`, '');
    if (newPass && newPass.length >= 8) {
      resetPassMut.mutate({ id: user.id, newPassword: newPass });
    } else if (newPass !== null) {
      alert('La contraseña debe tener al menos 8 caracteres.');
    }
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Title order={2}>Administración de Usuarios</Title>
        <Button leftSection={<IconUserPlus size={16} />} onClick={openCreateModal}>
          Nuevo Usuario
        </Button>
      </Group>

      <Card shadow="sm" padding="lg" radius="md" withBorder>
        {isLoading ? (
          <div>Cargando...</div>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Correo Electrónico</Table.Th>
                <Table.Th>Rol</Table.Th>
                <Table.Th>Estado</Table.Th>
                <Table.Th>Último Acceso</Table.Th>
                <Table.Th>Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {users?.map((user) => {
                const isSuperadmin = user.role === 'SUPERADMIN';
                const isSelf = currentUser?.id === user.id;
                
                return (
                  <Table.Tr key={user.id}>
                    <Table.Td>{user.email}</Table.Td>
                    <Table.Td>
                      <Badge color={user.role === 'SUPERADMIN' ? 'grape' : user.role === 'ADMIN' ? 'blue' : 'gray'}>
                        {user.role}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={user.status === 'ACTIVE' ? 'green' : 'red'}>
                        {user.status}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Nunca'}</Table.Td>
                    <Table.Td>
                      <Group gap="xs">
                        <Tooltip label="Editar">
                          <ActionIcon variant="light" color="indigo" onClick={() => openEditModal(user)} disabled={isSuperadmin || isSelf}>
                            <IconEdit size={16} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Restablecer contraseña">
                          <ActionIcon variant="light" color="orange" onClick={() => handleResetPassword(user)} disabled={isSuperadmin && !isSelf}>
                            <IconKey size={16} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label={user.status === 'ACTIVE' ? 'Desactivar' : 'Activar'}>
                          <ActionIcon 
                            variant="light" 
                            color={user.status === 'ACTIVE' ? 'red' : 'green'} 
                            onClick={() => handleToggleStatus(user)}
                            disabled={isSuperadmin || isSelf}
                          >
                            {user.status === 'ACTIVE' ? <IconLock size={16} /> : <IconLockOpen size={16} />}
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} title={editingUser ? "Editar Usuario" : "Nuevo Usuario"}>
        <Stack gap="md">
          <TextInput
            label="Correo Electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {!editingUser && (
            <PasswordInput
              label="Contraseña"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          )}
          <Select
            label="Rol"
            value={role}
            onChange={(val) => setRole(val || 'OPERATOR')}
            data={[
              { value: 'OPERATOR', label: 'Operador' },
              { value: 'ADMIN', label: 'Administrador' },
            ]}
            disabled={currentUser?.role !== 'SUPERADMIN'} // Solo superadmin puede crear admins
          />
          <Button onClick={handleSubmit} loading={createUserMut.isPending || updateUserMut.isPending}>
            Guardar
          </Button>
        </Stack>
      </Modal>
    </div>
  );
}