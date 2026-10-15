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

  async getAdvancedSummary(params: { from?: string; to?: string; categoryId?: string; brand?: string; locationId?: string }) {
    const { from, to, categoryId, brand, locationId } = params;
    
    const dateFilter = (from && to) ? {
      occurredAt: { gte: new Date(from), lte: new Date(to) }
    } : {};

    // 1. Valor estimado del inventario y distribución por categoría/marca
    const stockLevels = await this.prisma.stockLevel.findMany({
      where: { locationId: locationId || undefined },
      include: { 
        product: { 
          select: { 
            id: true, name: true, cost: true, categoryId: true, brand: true,
            category: { select: { name: true } }
          } 
        } 
      }
    });

    let inventoryValue = 0;
    const categoryDistribution: Record<string, number> = {};
    const brandDistribution: Record<string, number> = {};

    stockLevels.forEach(sl => {
      if (sl.product.cost) {
        inventoryValue += Number(sl.product.cost) * sl.quantity;
      }
      const catName = sl.product.category?.name || 'Sin categoría';
      categoryDistribution[catName] = (categoryDistribution[catName] || 0) + sl.quantity;
      
      const brandName = sl.product.brand || 'Sin marca';
      brandDistribution[brandName] = (brandDistribution[brandName] || 0) + sl.quantity;
    });

    // 2. Productos con más movimiento (Top 5)
    const movementsRaw = await this.prisma.movement.groupBy({
      by: ['productId'],
      where: dateFilter,
      _count: { _all: true },
      orderBy: { _count: { id: 'desc' } },
      take: 5
    });

    const topProductIds = movementsRaw.map(m => m.productId);
    const topProducts = await this.prisma.product.findMany({
      where: { id: { in: topProductIds } },
      select: { id: true, name: true, sku: true }
    });

    const topMovedProducts = movementsRaw.map(m => {
      const prod = topProducts.find(p => p.id === m.productId);
      return { product: prod, movements: m._count._all };
    });

    // 3. Productos sin movimiento en el periodo (Dead Stock)
    const allProductIds = await this.prisma.product.findMany({ where: { status: 'ACTIVE' }, select: { id: true } });
    const movedProductIds = new Set(movementsRaw.map(m => m.productId));
    const deadStockCount = allProductIds.length - movedProductIds.size;

    // 4. Bloque de Motocicletas
    const vehiclesInStock = await this.prisma.vehicleUnit.groupBy({
      by: ['model'],
      where: { status: 'IN_STOCK' },
      _count: { _all: true }
    });

    const salesByPeriod = await this.prisma.vehicleUnit.count({
      where: { soldAt: { gte: new Date(from || '1970-01-01'), lte: new Date(to || new Date()) } }
    });

    const openClaims = await this.prisma.warrantyClaim.count({ where: { status: 'OPEN' } });

    // Garantías por vencer (ej. próximos 15 días)
    const expiringDate = new Date();
    expiringDate.setDate(expiringDate.getDate() + 15);
    
    const soldVehicles = await this.prisma.vehicleUnit.findMany({
      where: { status: 'SOLD', warrantyMonths: { not: null } }
    });

    let expiringWarranties = 0;
    soldVehicles.forEach(v => {
      if (v.warrantyStartDate && v.warrantyMonths) {
        const expiresAt = new Date(v.warrantyStartDate);
        expiresAt.setMonth(expiresAt.getMonth() + v.warrantyMonths);
        if (expiresAt <= expiringDate && expiresAt >= new Date()) {
          expiringWarranties++;
        }
      }
    });

    // 5. Tendencias (Comparación periodo actual vs anterior)
    let previousPeriodMovements = 0;
    let currentPeriodMovements = 0;

    if (from && to) {
      const startDate = new Date(from);
      const endDate = new Date(to);
      const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const prevStartDate = new Date(startDate);
      prevStartDate.setDate(prevStartDate.getDate() - diffDays);
      
      const prevEndDate = new Date(startDate);

      currentPeriodMovements = await this.prisma.movement.count({
        where: { occurredAt: { gte: startDate, lte: endDate } }
      });

      previousPeriodMovements = await this.prisma.movement.count({
        where: { occurredAt: { gte: prevStartDate, lte: prevEndDate } }
      });
    }

    const variation = previousPeriodMovements > 0 
      ? ((currentPeriodMovements - previousPeriodMovements) / previousPeriodMovements) * 100 
      : currentPeriodMovements > 0 ? 100 : 0;

    return {
      inventory: {
        estimatedValue: inventoryValue,
        categoryDistribution,
        brandDistribution,
        topMovedProducts,
        deadStockCount
      },
      vehicles: {
        inStockByModel: vehiclesInStock,
        salesInPeriod: salesByPeriod,
        openClaims,
        expiringWarranties
      },
      trends: {
        current: currentPeriodMovements,
        previous: previousPeriodMovements,
        variationPercentage: parseFloat(variation.toFixed(2))
      }
    };
  }
}