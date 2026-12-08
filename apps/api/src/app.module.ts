import { ExecutionContext, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE, APP_GUARD } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { DeviceThrottlerGuard } from './common/guards/device-throttler.guard';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import configuration from './config/configuration';
import validationSchema from './config/validation';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RequestIdInterceptor } from './common/interceptors/request-id.interceptor';
import { PrismaModule } from '../prisma/prisma.module'; 
import { AuthModule } from './auth/auth.module';
import { SeedModule } from './seed/seed.module';
import { UnifiedAuthGuard } from './auth/guards/unified-auth.guard';
import { ProductsModule } from './products/products.module';
import { IdempotencyModule } from './idempotency/idempotency.module';
import { IdempotencyInterceptor } from './idempotency/idempotency.interceptor'; 
import { MovementsModule } from './movements/movements.module';
import { DevicesModule } from './devices/devices.module';
import { JwtModule } from '@nestjs/jwt';
import { VehiclesModule } from './vehicles/vehicles.module';
import { WarrantyModule } from './warranty/warranty.module';
import { ScansModule } from './scans/scans.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UsersModule } from './users/users.module';
import { VehicleModelsModule } from './vehicle-models/vehicle-models.module';
import { BusinessRulesModule } from './business-rules/business-rules.module';
import { LocationsModule } from './locations/locations.module';
import { SyncModule } from './sync/sync.module';
import { AlertsModule } from './alerts/alerts.module';
import { AuditModule } from './audit/audit.module';
import { ImportsModule } from './imports/imports.module';
import { AuditInterceptor } from './audit/audit.interceptor';
import { ScanRulesModule } from './scan-rules/scan-rules.module';
import { SuppliersModule } from './suppliers/suppliers.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
      validationOptions: {
        allowUnknown: true,
        abortEarly: false,
      },
    }),
    // Paso 13: límite distinto para dispositivos de servicio y para el resto.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: Number(config.get('THROTTLE_TTL_MS') ?? 60000),
          limit: (context: ExecutionContext) => {
            const req = context.switchToHttp().getRequest();
            return req.user?.type === 'DEVICE'
              ? Number(config.get('THROTTLE_DEVICE_LIMIT') ?? 600)
              : Number(config.get('THROTTLE_LIMIT') ?? 100);
          },
        },
      ],
    }),
    PrismaModule,
    AuthModule,
    SeedModule,
    ProductsModule,
    IdempotencyModule,
    MovementsModule,
    DevicesModule, 
    VehiclesModule,
    WarrantyModule,
    ScansModule,
    DashboardModule,
    UsersModule,
    VehicleModelsModule,
    LocationsModule,
    BusinessRulesModule,
    AlertsModule,
    SyncModule,
    AuditModule,
    ImportsModule,
    ScanRulesModule,
    SuppliersModule,
    JwtModule.register({}), 
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestIdInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: IdempotencyInterceptor,
    },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    },
    {
      provide: APP_GUARD,
      useClass: UnifiedAuthGuard, 
    },
    {
      provide: APP_GUARD,
      useClass: DeviceThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor, // <--- Agrega esto al final de los interceptores
    },
  ],
})
export class AppModule {}