import { Router } from 'express';
import {
  cartValidateSchema,
  newsletterSchema,
  productListQuerySchema,
  productSlugParamSchema,
  searchQuerySchema,
} from '@puravi/shared';
import { catalogController } from '../../../controllers/catalog.controller.js';
import { searchRateLimiter } from '../../../middleware/rateLimiter.js';
import { validate } from '../../../middleware/validate.js';

export const storeCatalogRouter = Router();

storeCatalogRouter.get('/categories', catalogController.listCategories);
storeCatalogRouter.get(
  '/products',
  validate({ query: productListQuerySchema }),
  catalogController.listProducts,
);
storeCatalogRouter.get('/products/featured', catalogController.getFeatured);
storeCatalogRouter.get(
  '/products/:slug',
  validate({ params: productSlugParamSchema }),
  catalogController.getProductBySlug,
);
storeCatalogRouter.get(
  '/search',
  searchRateLimiter,
  validate({ query: searchQuerySchema }),
  catalogController.searchProducts,
);
storeCatalogRouter.get('/settings/public', catalogController.getPublicSettings);
storeCatalogRouter.post(
  '/newsletter',
  validate({ body: newsletterSchema }),
  catalogController.subscribeNewsletter,
);
storeCatalogRouter.post(
  '/cart/validate',
  validate({ body: cartValidateSchema }),
  catalogController.validateGuestCart,
);
