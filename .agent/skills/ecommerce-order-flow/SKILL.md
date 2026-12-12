---
name: ecommerce-order-flow
description: State machine and transactional workflow for cart merging, checkout reservation, payment capture, stock release, and order fulfilment transitions.
---
# E-Commerce Order Flow Skill

## 1. Cart Lifecycle
- **Guest**: Stored in `localStorage` (`puravi_cart`). Validated via `POST /api/v1/store/cart/validate` so the UI always displays live DB prices and stock.
- **Login at Checkout**: After login/OTP, client calls `POST /api/v1/store/cart/merge` with guest items; server merges quantities (capped at available stock) into `carts`/`cart_items` and clears guest storage.

## 2. Order Status State Machine
Allowed transitions:
- `PENDING` -> `PAID` | `CANCELLED`
- `PAID` -> `PACKED` | `CANCELLED` | `REFUNDED`
- `PACKED` -> `SHIPPED` | `CANCELLED`
- `SHIPPED` -> `DELIVERED`
- `DELIVERED` -> `REFUNDED`
- `CANCELLED` -> (terminal)
- `REFUNDED` -> (terminal)

Reject any invalid transition with `400 Bad Request` (`INVALID_STATUS_TRANSITION`).

## 3. Stock Reservation & Release
- Creating a `PENDING` Razorpay order reserves stock for 15 minutes (`reservedUntil`).
- A background interval job runs every 2 minutes: finds `PENDING` orders where `reservedUntil < now`, marks them `CANCELLED`, increments `product_variants.stock`, and writes `ORDER_RELEASED` to `inventory_movements` inside a transaction.
- COD orders (when `codEnabled === true`) decrement stock immediately, set `status = 'PAID'`? No — COD orders stay `status = 'PENDING'` (or `PACKED` once confirmed) with `paymentMethod = 'COD'`, `paymentStatus = 'PENDING'`, and `reservedUntil = null` (stock is committed).
