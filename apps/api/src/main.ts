import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import express from 'express';
import { requestLogger } from './common/middleware/request-logger.middleware';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // API-15: Seguridad con Helmet
  // Log de cada petición con su X-Request-Id (permite seguir una llamada de Soporte en ambos servicios).
  app.use(requestLogger);

  app.use(helmet());

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ limit: '2mb', extended: true }));

  // Configuración global de validación (coincide con API-01)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Configuración de CORS usando la variable de entorno
  const corsOrigins = process.env.CORS_ORIGINS?.split(',').map((o) => o.trim()).filter(Boolean);
  if (!corsOrigins || corsOrigins.length === 0) {
    throw new Error('CORS_ORIGINS es requerido: define la lista de orígenes separados por coma');
  }
  app.enableCors({
    origin: corsOrigins,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: 'Content-Type, Accept, Authorization, Idempotency-Key, X-Request-Secret, X-Request-Id, X-Caller',
    credentials: true,
  });

  // Configuración de Swagger
  const config = new DocumentBuilder()
    .setTitle('Control de Inventario API')
    .setDescription('API para gestión de refacciones, motocicletas (VIN) y garantías')
    .setVersion('1.0')
    .addBearerAuth() // Para el login web (JWT)
    .addApiKey({ type: 'apiKey', name: 'Authorization', in: 'header' }, 'Device') // Para credenciales de dispositivo
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  app.use(cookieParser())

  await app.listen(process.env.PORT || 3000);
}
bootstrap();