import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import hpp from 'hpp';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { BRAND_CONFIG } from '@puravi/shared';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { openApiSpec } from './config/swagger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { globalRateLimiter } from './middleware/rateLimiter.js';
import { adminAuthRouter } from './routes/v1/admin/auth.routes.js';
import { adminInventoryRouter } from './routes/v1/admin/inventory.routes.js';
import { adminOperationsRouter } from './routes/v1/admin/operations.routes.js';
import { adminOrdersRouter } from './routes/v1/admin/orders.routes.js';
import { adminProductsRouter } from './routes/v1/admin/products.routes.js';
import { storeAccountRouter } from './routes/v1/store/account.routes.js';
import { storeAuthRouter } from './routes/v1/store/auth.routes.js';
import { storeCatalogRouter } from './routes/v1/store/catalog.routes.js';
import { storeCheckoutRouter } from './routes/v1/store/checkout.routes.js';
import { storeWebhookRouter } from './routes/v1/store/webhook.routes.js';
import { NotFoundError } from './utils/errors.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      hsts: env.NODE_ENV === 'production',
    }),
  );

  const allowedOrigins = new Set([env.STOREFRONT_ORIGIN, env.ADMIN_ORIGIN]);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );

  if (env.NODE_ENV !== 'test') {
    app.use(pinoHttp({ logger }));
  }

  app.use(globalRateLimiter);
  app.use(cookieParser());

  // Mount raw-body webhook route BEFORE express.json() so HMAC verifies exact raw bytes
  app.use('/api/v1/store/webhooks', storeWebhookRouter);

  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.use(hpp());

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: `${BRAND_CONFIG.name} API`,
        status: 'ok',
        env: env.NODE_ENV,
      },
    });
  });

  if (env.NODE_ENV !== 'production') {
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  }

  app.use('/api/v1/store/auth', storeAuthRouter);
  app.use('/api/v1/store/account', storeAccountRouter);
  app.use('/api/v1/store/checkout', storeCheckoutRouter);
  app.use('/api/v1/store', storeCatalogRouter);
  app.use('/api/v1/admin/auth', adminAuthRouter);
  app.use('/api/v1/admin/inventory', adminInventoryRouter);
  app.use('/api/v1/admin/orders', adminOrdersRouter);
  app.use('/api/v1/admin', adminProductsRouter);
  app.use('/api/v1/admin', adminOperationsRouter);

  app.use((_req, _res, next) => {
    next(new NotFoundError('Endpoint not found', 'ROUTE_NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
