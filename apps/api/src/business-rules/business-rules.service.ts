import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BusinessRulesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.businessRule.findMany({ orderBy: { key: 'asc' } });
  }

  async getRuleValue(key: string): Promise<string | null> {
    const rule = await this.prisma.businessRule.findUnique({ where: { key } });
    return rule?.value || null;
  }

  async getThreshold(key: string): Promise<number> {
    const val = await this.getRuleValue(key);
    return val ? parseInt(val, 10) : 0;
  }

  async update(key: string, value: string) {
    return this.prisma.businessRule.upsert({
      where: { key },
      update: { value },
      create: { key, value }
    });
  }
}