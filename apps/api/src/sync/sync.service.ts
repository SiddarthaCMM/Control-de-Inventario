import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ScansService } from '../scans/scans.service';
import { MovementsService } from '../movements/movements.service';
import { IdempotencyService } from '../idempotency/idempotency.service';
import { SyncBatchDto } from './dto/sync-batch.dto';

@Injectable()
export class SyncService {
  constructor(
    private prisma: PrismaService,
    private scansService: ScansService,
    private movementsService: MovementsService,
    private idempotencyService: IdempotencyService,
  ) {}

  async syncBatch(dto: SyncBatchDto, actor: any) {
    const results = [];

    // Ordenar por fecha de ocurrencia para mantener la cronología del inventario
    const sortedItems = [...dto.items].sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime());

    for (const item of sortedItems) {
      try {
        // 1. Verificar duplicados por clientId (Idempotencia)
        const existingScan = await this.prisma.scan.findUnique({ where: { clientScanId: item.clientId } });
        if (existingScan) {
          results.push({ clientId: item.clientId, status: 'DUPLICATE', resourceId: existingScan.id });
          continue;
        }

        const op = `POST:/movements`;
        const existingMovement = await this.idempotencyService.getResponse(item.clientId, actor.id, op);
        if (existingMovement) {
          results.push({ clientId: item.clientId, status: 'DUPLICATE', resourceId: existingMovement.resourceId });
          continue;
        }

        // 2. Procesar SCAN
        if (item.kind === 'SCAN') {
          if (!actor.scopes.includes('SCAN')) {
            throw new Error('FORBIDDEN');
          }
          const scanResult = await this.scansService.interpret({ ...item.payload, clientScanId: item.clientId }, actor);
          results.push({ clientId: item.clientId, status: 'APPLIED', resourceId: scanResult.scanId });
        } 
        
        // 3. Procesar MOVEMENT
        else if (item.kind === 'MOVEMENT') {
          const requiredScope = item.payload.type === 'ENTRY' ? 'MOVEMENT_ENTRY' : 'MOVEMENT_EXIT';
          if (!actor.scopes.includes(requiredScope)) {
            throw new Error('FORBIDDEN');
          }
          
          // Usamos el servicio directo. Si el stock es insuficiente, lanzará ApiException
          const movement = await this.movementsService.create(item.payload, { id: actor.id, type: actor.type });
          
          // Guardamos la idempotencia para futuras sincronizaciones
          await this.idempotencyService.saveResponse(
            item.clientId, actor.id, op, 
            this.idempotencyService.hashRequest(item.payload), 201, movement, movement.id
          );
          
          results.push({ clientId: item.clientId, status: 'APPLIED', resourceId: movement.id });
        }

      } catch (error) {
        // Tipamos el error como any para poder acceder a sus propiedades
        const e = error as any;
        
        if (e.message === 'FORBIDDEN' || e.status === 403) {
          results.push({ clientId: item.clientId, status: 'REJECTED', code: 'FORBIDDEN', message: 'Sin permisos' });
        } else if (e.code === 'INSUFFICIENT_STOCK') {
          results.push({ clientId: item.clientId, status: 'REJECTED', code: 'INSUFFICIENT_STOCK', message: e.message, details: e.details });
        } else if (e.status >= 500 || e.code === 'NETWORK') {
          results.push({ clientId: item.clientId, status: 'FAILED', code: 'SERVER_ERROR', message: 'Error temporal' });
        } else {
          results.push({ clientId: item.clientId, status: 'REJECTED', code: 'VALIDATION_ERROR', message: e.message });
        }
      }
    }

    return { results };
  }
}