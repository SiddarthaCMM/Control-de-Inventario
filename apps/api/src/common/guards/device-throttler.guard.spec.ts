import { DeviceThrottlerGuard } from './device-throttler.guard';

// getTracker es protegido: se invoca desde el prototipo, sin construir el guard.
function tracker(req: Record<string, any>): Promise<string> {
  return (DeviceThrottlerGuard.prototype as any).getTracker.call(null, req);
}

describe('DeviceThrottlerGuard.getTracker', () => {
  it('cuenta por id de dispositivo cuando la petición es de un dispositivo', async () => {
    await expect(
      tracker({ ip: '10.0.0.5', user: { type: 'DEVICE', id: 'dev-1', scopes: [] } }),
    ).resolves.toBe('device:dev-1');
  });

  it('dos dispositivos en la misma IP no comparten contador', async () => {
    const a = await tracker({ ip: '10.0.0.5', user: { type: 'DEVICE', id: 'dev-1' } });
    const b = await tracker({ ip: '10.0.0.5', user: { type: 'DEVICE', id: 'dev-2' } });
    expect(a).not.toBe(b);
  });

  it('usuarios web se siguen contando por IP', async () => {
    await expect(
      tracker({ ip: '10.0.0.7', user: { type: 'USER', id: 'u-1', role: 'ADMIN' } }),
    ).resolves.toBe('10.0.0.7');
  });

  it('rutas públicas (sin usuario) se cuentan por IP', async () => {
    await expect(tracker({ ip: '10.0.0.9' })).resolves.toBe('10.0.0.9');
  });
});