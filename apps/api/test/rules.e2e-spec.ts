import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../prisma/prisma.service';

describe('Reglas Críticas de Negocio (API-18)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let testProductId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();

    prisma = app.get(PrismaService);

    // Login como admin para obtener token
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: process.env.SUPERADMIN_EMAIL, password: process.env.SUPERADMIN_PASSWORD });
    
    adminToken = loginRes.body.accessToken;
  });

  afterAll(async () => {
    // Limpieza de datos de prueba si se crearon
    if (testProductId) {
      await prisma.productCode.deleteMany({ where: { productId: testProductId } });
      await prisma.movement.deleteMany({ where: { productId: testProductId } });
      await prisma.stockLevel.deleteMany({ where: { productId: testProductId } });
      await prisma.product.delete({ where: { id: testProductId } }).catch(() => {});
    }
    await app.close();
  });

  describe('1. Autenticación y Autorización', () => {
    it('❌ Debe rechazar acceso sin token (401)', async () => {
      const res = await request(app.getHttpServer()).get('/products');
      expect(res.status).toBe(401);
    });

    it('❌ Debe rechazar creación de producto sin token (401)', async () => {
      const resNoToken = await request(app.getHttpServer())
        .post('/products')
        .send({ sku: 'TEST_UNAUTH', name: 'Test', categoryId: 'fake', codes: [] });
        
      expect(resNoToken.status).toBe(401);
    });
  });

  describe('2. Validaciones de Movimientos y Stock', () => {
    beforeAll(async () => {
      // Crear un producto de prueba para los movimientos
      const cat = await prisma.productCategory.findFirst();
      const prod = await prisma.product.create({
        data: {
          sku: 'TEST_STOCK_001',
          name: 'Producto Prueba Stock',
          categoryId: cat!.id,
          codes: { create: { value: 'TEST_STOCK_CODE_001' } },
          stock: { create: { locationId: (await prisma.location.findFirst({ where: { code: 'MAIN' } }))!.id, quantity: 5 } }
        }
      });
      testProductId = prod.id;
    });

    it('❌ Debe rechazar cantidad 0 o negativa (400)', async () => {
      const res = await request(app.getHttpServer())
        .post('/movements')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ productId: testProductId, type: 'ENTRY', quantity: 0 });
      
      expect(res.status).toBe(400);
    });

    it('❌ Debe rechazar salida mayor a existencias (422 INSUFFICIENT_STOCK)', async () => {
      const res = await request(app.getHttpServer())
        .post('/movements')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ productId: testProductId, type: 'EXIT', quantity: 100 });
      
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('INSUFFICIENT_STOCK');
      expect(res.body.details.available).toBe(5);
    });

    it('✅ Debe permitir salida igual a existencias', async () => {
      const res = await request(app.getHttpServer())
        .post('/movements')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ productId: testProductId, type: 'EXIT', quantity: 5 });
      
      expect(res.status).toBe(201);
      expect(res.body.stockAfter).toBe(0);
    });
  });

  describe('3. Validaciones de VIN (API-30)', () => {
    it('❌ Debe rechazar VIN con letras prohibidas (I, O, Q)', async () => {
      const res = await request(app.getHttpServer())
        .post('/vehicles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ vin: '3MZRF00A9N000000I', brand: 'Test', model: 'Test', year: 2024 });
      
      expect(res.status).toBe(400);
    });

    it('❌ Debe rechazar VIN con longitud incorrecta', async () => {
      const res = await request(app.getHttpServer())
        .post('/vehicles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ vin: '3MZRF00A9N', brand: 'Test', model: 'Test', year: 2024 });
      
      expect(res.status).toBe(400);
    });
  });

  describe('4. Idempotencia (API-11)', () => {
    it('✅ Misma key y cuerpo debe devolver el original (200/201)', async () => {
      const cat = await prisma.productCategory.findFirst();
      const body = { sku: 'TEST_IDEM_001', name: 'Test Idem', categoryId: cat!.id, codes: [{ value: 'CODE_IDEM_001' }] };
      
      const res1 = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('Idempotency-Key', 'key-12345')
        .send(body);
      
      const res2 = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('Idempotency-Key', 'key-12345')
        .send(body);

      expect(res1.status).toBe(201);
      expect(res2.status).toBe(201); // Devuelve el original
      expect(res2.headers['idempotent-replay']).toBe('true');
      
      // Limpieza (usando SKU en lugar de ID para evitar errores si el ID no se parseó)
      await prisma.productCode.deleteMany({ where: { value: 'CODE_IDEM_001' } });
      await prisma.product.deleteMany({ where: { sku: 'TEST_IDEM_001' } });
    });

    it('❌ Misma key pero cuerpo distinto debe devolver 409 Conflict', async () => {
      const cat = await prisma.productCategory.findFirst();
      const body1 = { sku: 'TEST_IDEM_002', name: 'Test Idem 2', categoryId: cat!.id, codes: [{ value: 'CODE_IDEM_002' }] };
      const body2 = { sku: 'TEST_IDEM_003', name: 'Test Idem 3', categoryId: cat!.id, codes: [{ value: 'CODE_IDEM_003' }] };
      
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('Idempotency-Key', 'key-67890')
        .send(body1);
      
      const res = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('Idempotency-Key', 'key-67890')
        .send(body2);

      expect(res.status).toBe(409);
      
      // Limpieza
      await prisma.productCode.deleteMany({ where: { value: { in: ['CODE_IDEM_002', 'CODE_IDEM_003'] } } });
      await prisma.product.deleteMany({ where: { sku: { in: ['TEST_IDEM_002', 'TEST_IDEM_003'] } } });
    });
  });
});