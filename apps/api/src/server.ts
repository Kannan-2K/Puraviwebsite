import { BRAND_CONFIG } from '@puravi/shared';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { checkoutService } from './services/checkout.service.js';

const app = createApp();

// Release expired PENDING Razorpay stock reservations every 2 minutes
const reservationTimer = setInterval(() => {
  checkoutService.releaseExpiredReservations().catch((err) => {
    logger.error({ err }, 'Reservation release job failed');
  });
}, 2 * 60 * 1000);
reservationTimer.unref();

app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV },
    `${BRAND_CONFIG.name} API listening on http://localhost:${env.PORT}`,
  );
});
