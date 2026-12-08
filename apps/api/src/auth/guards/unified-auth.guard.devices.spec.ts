// argon2 es nativo: se simula para que la prueba corra en cualquier equipo.
jest.mock('argon2', () => ({ verify: jest.fn((hash: string, token: string) => Promise.resolve(hash === `hash:${token}`)) }), { virtual: true });
jest.mock('@nestjs/jwt', () => ({ JwtService: class JwtService {} }));

import { Reflector } from '@nestjs/core';
import { UnifiedAuthGuard } from './unified-auth.guard';
import { SCOPES_KEY } from '../scopes.decorator';
import { DevicesController } from '../../devices/devices.controller';
import { DEVICE_SCOPES } from '../../devices/device-scopes';

function device(overrides: Record<string, unknown> = {}) {
  return {
    id: 'dev-1',
    status: 'ACTIVE',
    credentialHash: 'hash:secreto',
    credentialExpiresAt: new Date(Date.now() + 86_400_000),
    scopes: ['SCAN'],
    lastSeenAt: new Date(),
    ...overrides,
  };
}

function run(devices: unknown[], scopes: string[] | undefined, token = 'secreto') {
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => (key === SCOPES_KEY ? scopes : undefined));
  const prisma: any = { device: { findMany: jest.fn().mockResolvedValue(devices), update: jest.fn() } };
  const guard = new UnifiedAuthGuard(reflector, {} as any, prisma);
  const request: any = { headers: { authorization: `Device ${token}` } };
  const context: any = {
    getHandler: () => null,
    getClass: () => null,
    switchToHttp: () => ({ getRequest: () => request }),
  };
  return { result: guard.canActivate(context), request };
}

async function errorCode(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return 'OK';
  } catch (e: any) {
    return e.getResponse().code;
  }
}

describe('UnifiedAuthGuard: errores de dispositivo con código estable (app móvil)', () => {
  it('credencial desconocida o revocada → DEVICE_REVOKED', async () => {
    expect(await errorCode(run([device()], ['SCAN'], 'otra').result)).toBe('DEVICE_REVOKED');
  });

  it('credencial vencida → CREDENTIAL_EXPIRED', async () => {
    const expired = device({ credentialExpiresAt: new Date(Date.now() - 1000) });
    expect(await errorCode(run([expired], ['SCAN']).result)).toBe('CREDENTIAL_EXPIRED');
  });

  it('sin el alcance → FORBIDDEN', async () => {
    expect(await errorCode(run([device()], ['MOVEMENT_ENTRY']).result)).toBe('FORBIDDEN');
  });

  it('la ruta de renovación acepta a cualquier dispositivo activo', async () => {
    const scopes = Reflect.getMetadata(SCOPES_KEY, DevicesController.prototype.renewCredential);
    expect(scopes).toEqual(DEVICE_SCOPES);
    const { result, request } = run([device({ scopes: ['SCAN'] })], scopes);
    await expect(result).resolves.toBe(true);
    expect(request.user).toMatchObject({ type: 'DEVICE', id: 'dev-1' });
  });

  it('renueva con el id que dejó el guard', async () => {
    const service: any = { renewCredential: jest.fn().mockResolvedValue({ credential: 'nueva' }) };
    const controller = new DevicesController(service);
    await controller.renewCredential({ user: { type: 'DEVICE', id: 'dev-1' }, headers: { authorization: 'Device secreto' } });
    expect(service.renewCredential).toHaveBeenCalledWith('dev-1', 'secreto');
  });
});
