import { createHash, timingSafeEqual } from 'node:crypto';

export const LIQPAY_CHECKOUT_URL = 'https://www.liqpay.ua/api/3/checkout';

/** base64(sha1(privateKey + data + privateKey)) — same as LiqPay SDK str_to_sign. */
export function liqpaySignature(privateKey: string, dataBase64: string): string {
  return createHash('sha1')
    .update(privateKey + dataBase64 + privateKey)
    .digest('base64');
}

export interface LiqpayPaymentParams {
  publicKey: string;
  privateKey: string;
  action?: string;
  version?: number;
  amount: number;
  currency?: string;
  description: string;
  orderId: string;
  resultUrl: string;
  serverUrl: string;
  sandbox?: boolean;
  language?: string;
}

export function buildLiqpayPayment(
  params: LiqpayPaymentParams
): { data: string; signature: string; checkoutUrl: string } {
  const payload: Record<string, unknown> = {
    public_key: params.publicKey,
    version: params.version ?? 3,
    action: params.action ?? 'pay',
    amount: params.amount,
    currency: params.currency ?? 'UAH',
    description: params.description,
    order_id: params.orderId,
    result_url: params.resultUrl,
    server_url: params.serverUrl,
    language: params.language ?? 'uk',
  };
  if (params.sandbox) {
    payload['sandbox'] = 1;
  }
  const data = Buffer.from(JSON.stringify(payload)).toString('base64');
  return {
    data,
    signature: liqpaySignature(params.privateKey, data),
    checkoutUrl: LIQPAY_CHECKOUT_URL,
  };
}

/** Verifies a LiqPay server_callback (data + signature pair). */
export function verifyLiqpayCallback(
  privateKey: string,
  data: string,
  signature: string
): boolean {
  if (!data || !signature) {
    return false;
  }
  const expected = liqpaySignature(privateKey, data);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function decodeLiqpayData<T = Record<string, unknown>>(
  dataBase64: string
): T {
  return JSON.parse(Buffer.from(dataBase64, 'base64').toString('utf8')) as T;
}

/** LiqPay callback statuses that mean the money arrived. */
export function isLiqpaySuccessStatus(status: unknown): boolean {
  return status === 'success' || status === 'sandbox' || status === 'subscribed';
}
