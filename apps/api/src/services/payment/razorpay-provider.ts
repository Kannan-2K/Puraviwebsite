import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../../config/env.js';
import { safeEqualHex } from '../../utils/crypto.js';
import type {
  CreateGatewayOrderInput,
  CreateGatewayOrderResult,
  PaymentProvider,
  RefundGatewayInput,
  RefundGatewayResult,
  VerifyGatewaySignatureInput,
} from './payment-provider.js';

export class RazorpayProvider implements PaymentProvider {
  public readonly name = 'RAZORPAY' as const;
  private readonly client: Razorpay;

  constructor() {
    this.client = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult> {
    if (env.NODE_ENV === 'test' || env.RAZORPAY_KEY_ID === 'rzp_test_placeholder') {
      return {
        gatewayOrderId: `order_test_${crypto.randomBytes(8).toString('hex')}`,
        amountPaise: input.amountPaise,
        currency: input.currency,
      };
    }

    const order = await this.client.orders.create({
      amount: input.amountPaise,
      currency: input.currency,
      receipt: input.receipt,
    });

    return {
      gatewayOrderId: order.id,
      amountPaise: Number(order.amount),
      currency: 'INR',
    };
  }

  verifyPaymentSignature(input: VerifyGatewaySignatureInput): boolean {
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${input.gatewayOrderId}|${input.gatewayPaymentId}`)
      .digest('hex');

    return safeEqualHex(expected, input.gatewaySignature);
  }

  verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    return safeEqualHex(expected, signature);
  }

  async refundPayment(input: RefundGatewayInput): Promise<RefundGatewayResult> {
    if (env.NODE_ENV === 'test' || env.RAZORPAY_KEY_ID === 'rzp_test_placeholder') {
      return {
        gatewayRefundId: `rfnd_test_${crypto.randomBytes(8).toString('hex')}`,
        status: 'PROCESSED',
      };
    }

    const refund = await this.client.payments.refund(input.gatewayPaymentId, {
      amount: input.amountPaise,
      notes: input.reason ? { reason: input.reason } : undefined,
    });

    return {
      gatewayRefundId: refund.id,
      status: refund.status === 'processed' ? 'PROCESSED' : 'PENDING',
    };
  }
}

export const paymentProvider: PaymentProvider = new RazorpayProvider();
