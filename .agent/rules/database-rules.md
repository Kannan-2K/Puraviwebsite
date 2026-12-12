---
trigger: always_on
---
# Database Rules

1. **Migrations Only**: All schema changes must go through `prisma migrate dev` / `prisma migrate deploy`. Never manually alter production tables.
2. **Money as Integers**: Store all prices, discounts, shipping fees, taxes, and totals as `Int` in **paise** (1 INR = 100 paise). Never use `Float` or `Decimal` for currency.
3. **Transactions & Locking**:
   - Multi-step writes (order creation, stock reservation/decrement, payment capture, refund recording) MUST run inside `prisma.$transaction`.
   - Use `SELECT ... FOR UPDATE` or atomic conditional updates (`stock >= qty`) to prevent overselling.
4. **Order Snapshots**: Always snapshot `productName`, `sku`, `size`, `color`, `imageUrl`, and `unitPricePaise` into `order_items`, and snapshot shipping/billing addresses as JSONB on `orders`.
5. **Indexes**: Add indexes on all foreign keys, `slug`, `status`, `createdAt`, and a `GIN` index on `products.search_vector` (`tsvector`) for full-text search.
6. **Least Privilege**: Production DB user should have only `SELECT, INSERT, UPDATE, DELETE` on application tables (migrations run by a separate deploy step/role), over SSL.
