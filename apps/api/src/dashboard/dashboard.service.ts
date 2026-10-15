import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummary(params: { from?: string; to?: string }) {
    const { from, to } = params;
    
    const dateFilter = (from && to) ? {
      occurredAt: {
        gte: new Date(from),
        lte: new Date(to)
      }
    } : {};

    // 1. Conteos de productos
    const totalProducts = await this.prisma.product.count({ where: { status: 'ACTIVE' } });
    
    // Para saber los agotados y bajos de stock, buscamos los niveles de stock
    const stockLevels = await this.prisma.stockLevel.findMany({
      include: { product: { select: { minStock: true, status: true } } }
    });

    let outOfStockCount = 0;
    let lowStockCount = 0;
    const lowStockProducts: any[] = [];

    stockLevels.forEach(sl => {
      if (sl.product.status !== 'ACTIVE') return;
      
      const totalStockForProduct = sl.quantity; // Asumiendo 1 ubicación MAIN por ahora
      if (totalStockForProduct === 0) {
        outOfStockCount++;
      } else if (sl.product.minStock !== null && totalStockForProduct <= sl.product.minStock) {
        lowStockCount++;
        lowStockProducts.push({
          productId: sl.productId,
          stock: totalStockForProduct,
          minStock: sl.product.minStock
        });
      }
    });

    // 2. Movimientos recientes (últimos 10)
    const recentMovements = await this.prisma.movement.findMany({
      where: dateFilter,
      take: 10,
      orderBy: { occurredAt: 'desc' },
      include: { product: { select: { name: true, sku: true } } }
    });

    // 3. Movimientos por día (Entradas y Salidas)
    const movementsByDayRaw = await this.prisma.movement.groupBy({
      by: ['type'],
      where: dateFilter,
      _count: { quantity: true },
      _sum: { quantity: true }
    });

    const movementsByDay = movementsByDayRaw.map(m => ({
      type: m.type,
      count: m._count.quantity,
      totalQuantity: m._sum.quantity
    }));

    return {
      totalProducts,
      outOfStockCount,
      lowStockCount,
      lowStockProducts: lowStockProducts.slice(0, 10), // Top 10 bajos
      recentMovements,
      movementsByDay
    };
  }
}