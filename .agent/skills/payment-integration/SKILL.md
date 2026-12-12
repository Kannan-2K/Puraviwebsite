---
name: payment-integration
description: Step-by-step guide for Razorpay INR payment integration behind a PaymentProvider interface, including server-side total calculation, HMAC signature verification, idempotent webhook handling, and refunds.
---
# Payment Integration Skill

## 1. Provider Abstraction
- Implement `PaymentProvider` interface in `apps/api/src/services/payment/payment-provider.ts`:
  - `createOrder(input: { amountPaise: number; currency: 'INR'; receipt: string })`
  - `verifySignature(input: { orderId: string; paymentId: string; signature: string }): boolean`
  - `verifyWebhookSignature(rawBody: Buffer, signature: string): boolean`
  - `refundPayment(input: { paymentId: string; amountPaise: number; reason?: string })`
- Implement `RazorpayProvider` using `razorpay` SDK and `crypto.timingSafeEqual` for HMAC SHA256 checks.

## 2. Server-Side Order Creation
1. Accept only `items: [{ variantId, quantity }]`, `addressId` (or address payload), `couponCode`, `paymentMethod`, and `notes`.
2. Inside `prisma.$transaction`:
   - Lock variants (`SELECT ... FOR UPDATE`), verify `isActive` and `stock >= quantity`.
   - Compute `subtotalPaise` from DB `variant.pricePaise`, apply validated coupon `discountPaise`, compute `shippingPaise` & `taxPaise` (GST) from `store_settings`.
   - Decrement stock and log `inventory_movements` (`ORDER_RESERVED`), set `reservedUntil = now + 15m`.
   - Create `orders` (`PENDING`), `order_items` (with full snapshots), and `payments` (`CREATED`).
3. Create Razorpay order for `totalPaise` and return `{ orderNumber, gatewayOrderId, amountPaise, currency, keyId }`.

## 3. Verification & Idempotent Webhooks
- **Verify endpoint** (`POST /checkout/verify`): Verify HMAC `sha256(gatewayOrderId + "|" + gatewayPaymentId, keySecret)` using `timingSafeEqual`.
- **Webhook endpoint** (`POST /webhooks/razorpay`):
  1. Mount `express.raw({ type: 'application/json' })` BEFORE `express.json()`.
  2. Verify `x-razorpay-signature` against raw body using `RAZORPAY_WEBHOOK_SECRET`.
  3. Extract `x-razorpay-event-id`. Insert into `webhook_events`; if unique constraint fails, return `200 OK` immediately (idempotent).
  4. On `payment.captured`: mark `payments.status = 'CAPTURED'`, `orders.paymentStatus = 'PAID'`, `orders.status = 'PAID'`, clear `reservedUntil`, and trigger confirmation email.
  5. On `payment.failed`: mark payment failed and release reserved stock if order is still `PENDING`.
