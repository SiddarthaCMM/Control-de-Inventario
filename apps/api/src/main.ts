import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Configuración global de validación (coincide con API-01)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Configuración de CORS usando la variable de entorno
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',') || ['*'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: 'Content-Type, Accept, Authorization, Idempotency-Key, X-Request-Secret',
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