import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ScanRulesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.scanRule.findMany({ orderBy: { order: 'asc' } });
  }

  async findOne(id: string) {
    const rule = await this.prisma.scanRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException('Regla no encontrada');
    return rule;
  }

  create(data: any) {
    return this.prisma.scanRule.create({ data });
  }

  async update(id: string, data: any) {
    await this.findOne(id);
    return this.prisma.scanRule.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.scanRule.delete({ where: { id } });
  }

  // Probar una regla sin guardarla
  testRule(data: { matchType: string; pattern: string; extraction?: string; value: string }) {
    const { matchType, pattern, value } = data;
    let matches = false;
    
    try {
      if (matchType === 'EXACT') matches = value === pattern;
      if (matchType === 'PREFIX') matches = value.startsWith(pattern);
      if (matchType === 'REGEX') matches = new RegExp(pattern).test(value);
      if (matchType === 'JSON_PATH') {
        const json = JSON.parse(value);
        // Extracción básica de JSON_PATH (ej. $.sku)
        if (pattern.startsWith('$.')) {
          const key = pattern.substring(2);
          matches = json[key] !== undefined;
        }
      }
    } catch (e) {
      matches = false;
    }

    return { matches };
  }
}