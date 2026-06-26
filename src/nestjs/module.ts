import {
  DynamicModule,
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import type { RouteScopedCorsOptions } from '../types';
import { RouteScopedCorsMiddleware } from './middleware';
import { ROUTE_SCOPED_CORS_OPTIONS } from './tokens';

/**
 * Drop-in NestJS module that automatically applies per-route CORS method
 * scoping to every route in the application.
 *
 * @example
 * // app.module.ts
 * import { RouteScopedCorsModule } from 'route-scoped-cors/nestjs';
 *
 * @Module({
 *   imports: [RouteScopedCorsModule.forRoot()],
 * })
 * export class AppModule {}
 *
 * // With options:
 * RouteScopedCorsModule.forRoot({ fallbackMethods: ['GET', 'POST', 'OPTIONS'] })
 */
@Module({})
export class RouteScopedCorsModule implements NestModule {
  static forRoot(options: RouteScopedCorsOptions = {}): DynamicModule {
    return {
      module: RouteScopedCorsModule,
      global: true,
      providers: [
        { provide: ROUTE_SCOPED_CORS_OPTIONS, useValue: options },
        RouteScopedCorsMiddleware,
      ],
      exports: [RouteScopedCorsMiddleware],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(RouteScopedCorsMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
