import { BRAND_CONFIG } from '@puravi/shared';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: `${BRAND_CONFIG.name} E-Commerce API`,
    version: '1.0.0',
    description: 'REST API for Storefront (/api/v1/store/*) and Admin (/api/v1/admin/*)',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': { get: { summary: 'Health check', responses: { '200': { description: 'OK' } } } },
    '/store/auth/register': { post: { summary: 'Register customer', responses: { '201': { description: 'Created' } } } },
    '/store/auth/login': { post: { summary: 'Customer login', responses: { '200': { description: 'OK' } } } },
    '/store/auth/otp/request': { post: { summary: 'Request login OTP', responses: { '200': { description: 'OK' } } } },
    '/store/auth/otp/verify': { post: { summary: 'Verify login OTP', responses: { '200': { description: 'OK' } } } },
    '/store/products': { get: { summary: 'List published products', responses: { '200': { description: 'OK' } } } },
    '/store/products/featured': { get: { summary: 'Get featured, new arrivals, bestsellers', responses: { '200': { description: 'OK' } } } },
    '/store/products/{slug}': { get: { summary: 'Get product detail by slug', responses: { '200': { description: 'OK' } } } },
    '/store/search': { get: { summary: 'Full-text search products', responses: { '200': { description: 'OK' } } } },
    '/store/cart/validate': { post: { summary: 'Validate guest cart against live DB', responses: { '200': { description: 'OK' } } } },
    '/admin/auth/login': { post: { summary: 'Admin login', responses: { '200': { description: 'OK' } } } },
  },
};
