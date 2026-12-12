export interface CreateGatewayOrderInput {
  amountPaise: number;
  currency: 'INR';
  receipt: string;
}

export interface CreateGatewayOrderResult {
  gatewayOrderId: string;
  amountPaise: number;
  currency: 'INR';
}

export interface VerifyGatewaySignatureInput {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
}

export interface RefundGatewayInput {
  gatewayPaymentId: string;
  amountPaise: number;
  reason?: string;
}

export interface RefundGatewayResult {
  gatewayRefundId: string;
  status: 'PENDING' | 'PROCESSED';
}

export interface PaymentProvider {
  readonly name: 'RAZORPAY';
  createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult>;
  verifyPaymentSignature(input: VerifyGatewaySignatureInput): boolean;
  verifyWebhookSignature(rawBody: Buffer, signature: string): boolean;
  refundPayment(input: RefundGatewayInput): Promise<RefundGatewayResult>;
}
