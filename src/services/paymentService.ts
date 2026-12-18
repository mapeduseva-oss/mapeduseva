import { auth } from './firebase';
import { formatCompactCurrencyINR } from '../utils/numberFormat';

export interface ServerGatewayReadiness {
  razorpay: { configured: boolean; keyId?: string | null };
  cashfree: { configured: boolean; environment?: 'sandbox' | 'production' };
  enkash: { configured: boolean; environment?: 'sandbox' | 'production' };
  payu: { configured: boolean };
  easebuzz: { configured: boolean };
  phonepe: { configured: boolean };
  instamojo: { configured: boolean };
  paytm: { configured: boolean };
  stripe: { configured: boolean };
}

export interface RazorpayConfigResponse {
  razorpayConfigured: boolean;
  keyId: string | null;
  currency: string;
  gateways?: ServerGatewayReadiness;
}

export interface CreateOrderResponse {
  configured: boolean;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export interface VerifySignatureResponse {
  verified: boolean;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  verifiedAt: string;
}

export interface CashfreeCreateOrderResponse {
  configured: boolean;
  cfOrderId: string;
  orderId: string;
  paymentSessionId: string;
  environment: 'sandbox' | 'production';
}

export interface CashfreeVerifyResponse {
  verified: boolean;
  orderId: string;
  cfOrderId: string;
  orderStatus: string;
  verifiedAt: string;
}

export interface EnkashCreateOrderResponse {
  configured: boolean;
  orderId: string;
  environment: 'sandbox' | 'production';
  checksum: string;
  gatewayOrderId: string;
}

export function formatINR(amount: number, options?: { exact?: boolean }): string {
  return formatCompactCurrencyINR(amount, { exact: options?.exact ?? true });
}

export interface GstCalculationResult {
  gstEnabled: boolean;
  gstRate: number;
  gstMode: 'inclusive' | 'exclusive';
  taxableAmount: number;
  tax: number;
  totalAmount: number;
}

export function calculateOrderGst(params: {
  discountedBase: number;
  gstEnabled?: boolean;
  gstRate?: number;
  gstMode?: 'inclusive' | 'exclusive';
}): GstCalculationResult {
  const base = Math.max(0, Math.round(params.discountedBase || 0));
  const gstEnabled = params.gstEnabled !== false;
  const rawRate = typeof params.gstRate === 'number' && Number.isFinite(params.gstRate) ? params.gstRate : 0;
  const gstRate = Math.min(28, Math.max(0, rawRate));
  const gstMode: 'inclusive' | 'exclusive' =
    params.gstMode === 'exclusive' ? 'exclusive' : 'inclusive';

  if (!gstEnabled || gstRate <= 0 || base <= 0) {
    return {
      gstEnabled,
      gstRate: gstEnabled ? gstRate : 0,
      gstMode,
      taxableAmount: base,
      tax: 0,
      totalAmount: base,
    };
  }

  if (gstMode === 'exclusive') {
    const tax = Math.round((base * gstRate) / 100);
    return {
      gstEnabled: true,
      gstRate,
      gstMode: 'exclusive',
      taxableAmount: base,
      tax,
      totalAmount: base + tax,
    };
  }

  const tax = Math.round((base * gstRate) / (100 + gstRate));
  return {
    gstEnabled: true,
    gstRate,
    gstMode: 'inclusive',
    taxableAmount: Math.max(0, base - tax),
    tax,
    totalAmount: base,
  };
}

export async function getPaymentGatewayConfig(): Promise<RazorpayConfigResponse> {
  try {
    const res = await fetch('/api/payments/config');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { razorpayConfigured: false, keyId: null, currency: 'INR' };
    }
    return await res.json();
  } catch {
    return { razorpayConfigured: false, keyId: null, currency: 'INR' };
  }
}

export async function loadRazorpayCheckoutScript(): Promise<boolean> {
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function loadCashfreeCheckoutScript(): Promise<boolean> {
  if ((window as unknown as { Cashfree?: unknown }).Cashfree) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in to initiate a payment.');
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function createServerRazorpayOrder(
  amountInr: number,
  receiptId: string,
  notes?: Record<string, string>
): Promise<CreateOrderResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/payments/create-order', {
    method: 'POST',
    headers,
    body: JSON.stringify({ amountInr, receiptId, notes }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to create Razorpay order.');
  }
  return data as CreateOrderResponse;
}

export async function verifyServerRazorpaySignature(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<VerifySignatureResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/payments/verify-signature', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok || !data.verified) {
    throw new Error(data.error || 'Payment signature verification failed.');
  }
  return data as VerifySignatureResponse;
}

export async function createServerCashfreeOrder(payload: {
  amountInr: number;
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}): Promise<CashfreeCreateOrderResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/payments/cashfree/create-order', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to create Cashfree payment order.');
  }
  return data as CashfreeCreateOrderResponse;
}

export async function verifyServerCashfreeOrder(
  orderId: string
): Promise<CashfreeVerifyResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/payments/cashfree/verify', {
    method: 'POST',
    headers,
    body: JSON.stringify({ orderId }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to verify Cashfree payment.');
  }
  return data as CashfreeVerifyResponse;
}

export async function createServerEnkashOrder(payload: {
  amountInr: number;
  orderId: string;
}): Promise<EnkashCreateOrderResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/payments/enkash/create-order', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to initiate Enkash payment order.');
  }
  return data as EnkashCreateOrderResponse;
}
