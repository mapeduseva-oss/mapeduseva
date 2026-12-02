import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response, NextFunction } from 'express';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', true);

// Raw body capture for Razorpay webhook signature verification
app.use(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' })
);

app.use(express.json({ limit: '1mb' }));

interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
  firebaseEmail?: string;
}

// Verify Firebase ID token using Google's public tokeninfo / JWKS-free Identity Toolkit lookup or JWT decode + project check
async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    // Load Firebase Web API Key from firebase-applet-config.json to verify token via Firebase Auth REST API
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) {
      res.status(503).json({ error: 'Firebase configuration missing on server.' });
      return;
    }
    const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
      apiKey?: string;
      projectId?: string;
    };

    if (!firebaseConfig.apiKey) {
      res.status(503).json({ error: 'Firebase API key unavailable.' });
      return;
    }

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!verifyRes.ok) {
      res.status(401).json({ error: 'Invalid or expired Firebase session.' });
      return;
    }

    const payload = (await verifyRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };

    const user = payload.users?.[0];
    if (!user?.localId) {
      res.status(401).json({ error: 'Unable to resolve authenticated user.' });
      return;
    }

    req.firebaseUid = user.localId;
    req.firebaseEmail = user.email;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(500).json({ error: 'Failed to verify user authentication.' });
  }
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: "Professional's Academy API", timestamp: new Date().toISOString() });
});

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMailConfig() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 465;
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE !== 'false'
      : port === 465;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const fromEmail = (process.env.WELCOME_FROM_EMAIL || 'mapeducation@gmail.com').trim();
  return {
    configured: Boolean(user && pass),
    host,
    port,
    secure,
    user,
    pass,
    fromEmail,
  };
}

app.get('/api/email/status', (_req: Request, res: Response) => {
  const cfg = getMailConfig();
  res.json({
    configured: cfg.configured,
    fromEmail: cfg.fromEmail,
    host: cfg.host,
    port: cfg.port,
  });
});

app.post('/api/auth/welcome-email', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
  const recipientEmail = (req.firebaseEmail || '').trim();
  if (!recipientEmail) {
    res.status(400).json({ sent: false, error: 'Authenticated account has no email address.' });
    return;
  }

  const cfg = getMailConfig();
  const body = (req.body || {}) as {
    fullName?: string;
    customSubject?: string;
    customBody?: string;
    fromEmail?: string;
  };

  const fullName =
    typeof body.fullName === 'string' && body.fullName.trim()
      ? body.fullName.trim().slice(0, 120)
      : recipientEmail.split('@')[0] || 'Learner';
  const subject =
    typeof body.customSubject === 'string' && body.customSubject.trim()
      ? body.customSubject.trim().slice(0, 200)
      : "Welcome to Professional's Academy — Your Learning Journey Begins!";
  const customBody =
    typeof body.customBody === 'string' && body.customBody.trim()
      ? body.customBody.trim().slice(0, 3000)
      : "Welcome to Professional's Academy (A Unit of M.A.P. Enterprises). Your learner account is ready—explore structured courses, focused video tutorials, and mock tests anytime from your Student Dashboard.";
  const displayFromEmail =
    typeof body.fromEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.fromEmail.trim())
      ? body.fromEmail.trim()
      : cfg.fromEmail;

  if (!cfg.configured) {
    res.json({
      sent: false,
      configured: false,
      fromEmail: displayFromEmail,
      recipientEmail,
      subject,
      reason: 'SMTP_USER and SMTP_PASS are not configured in server secrets.',
    });
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });

    const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    const dashboardLink = appUrl ? `${appUrl}/student/dashboard` : '';

    const safeName = escapeHtml(fullName);
    const safeCustomBody = escapeHtml(customBody).replace(/\n/g, '<br />');
    const safeFromEmail = escapeHtml(displayFromEmail);

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #ffffff;">
        <div style="background: #0B1F3A; color: #ffffff; padding: 24px 28px; border-bottom: 3px solid #F59E0B;">
          <p style="margin: 0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #FCD34D; font-weight: 700;">A Unit of M.A.P. Enterprises</p>
          <h1 style="margin: 6px 0 0; font-size: 22px; font-weight: 800;">Professional's Academy</h1>
        </div>
        <div style="padding: 28px; color: #1e293b; font-size: 14px; line-height: 1.6;">
          <p style="margin: 0 0 12px;">Dear <strong>${safeName}</strong>,</p>
          <p style="margin: 0 0 16px;">${safeCustomBody}</p>
          ${
            dashboardLink
              ? `<p style="margin: 20px 0;"><a href="${escapeHtml(dashboardLink)}" style="display: inline-block; background: #1D4ED8; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 600;">Open Student Dashboard</a></p>`
              : ''
          }
          <p style="margin: 18px 0 0; font-size: 12px; color: #64748b;">
            If you need assistance with course selection, fees, or password recovery, reply directly to <a href="mailto:${safeFromEmail}" style="color: #1D4ED8;">${safeFromEmail}</a>.
          </p>
        </div>
        <div style="background: #f8fafc; padding: 14px 28px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
          Sent by Professional's Academy (${safeFromEmail})
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: `Professional's Academy <${cfg.user || displayFromEmail}>`,
      replyTo: displayFromEmail,
      to: recipientEmail,
      subject,
      text: `Dear ${fullName},\n\n${customBody}\n\n${dashboardLink ? `Student Dashboard: ${dashboardLink}\n\n` : ''}Warm regards,\nProfessional's Academy (${displayFromEmail})`,
      html,
    });

    res.json({
      sent: true,
      configured: true,
      fromEmail: displayFromEmail,
      recipientEmail,
      subject,
      messageId: info.messageId,
    });
  } catch (err) {
    console.error('Welcome email dispatch failed:', err);
    res.status(200).json({
      sent: false,
      configured: true,
      fromEmail: displayFromEmail,
      recipientEmail,
      subject,
      reason: err instanceof Error ? err.message : 'SMTP transport failed.',
    });
  }
});

app.get('/api/payments/config', (_req: Request, res: Response) => {
  const rzpKeyId = process.env.RAZORPAY_KEY_ID || '';
  const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const rzpConfigured = Boolean(rzpKeyId && rzpKeySecret);

  const cfAppId = process.env.CASHFREE_APP_ID || '';
  const cfSecret = process.env.CASHFREE_SECRET_KEY || '';
  const cfEnv = process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox';
  const cfConfigured = Boolean(cfAppId && cfSecret);

  const enkashMid = process.env.ENKASH_MID || '';
  const enkashSecret = process.env.ENKASH_SECRET_KEY || '';
  const enkashEnv = process.env.ENKASH_ENV === 'production' ? 'production' : 'sandbox';
  const enkashConfigured = Boolean(enkashMid && enkashSecret);

  const payuConfigured = Boolean(process.env.PAYU_MERCHANT_KEY && process.env.PAYU_SALT);
  const easebuzzConfigured = Boolean(process.env.EASEBUZZ_KEY && process.env.EASEBUZZ_SALT);
  const phonepeConfigured = Boolean(process.env.PHONEPE_MERCHANT_ID && process.env.PHONEPE_SALT_KEY);
  const instamojoConfigured = Boolean(process.env.INSTAMOJO_API_KEY && process.env.INSTAMOJO_AUTH_TOKEN);
  const paytmConfigured = Boolean(process.env.PAYTM_MID && process.env.PAYTM_MERCHANT_KEY);
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);

  res.json({
    razorpayConfigured: rzpConfigured,
    keyId: rzpConfigured ? rzpKeyId : null,
    currency: 'INR',
    gateways: {
      razorpay: { configured: rzpConfigured, keyId: rzpConfigured ? rzpKeyId : null },
      cashfree: { configured: cfConfigured, environment: cfEnv },
      enkash: { configured: enkashConfigured, environment: enkashEnv },
      payu: { configured: payuConfigured },
      easebuzz: { configured: easebuzzConfigured },
      phonepe: { configured: phonepeConfigured },
      instamojo: { configured: instamojoConfigured },
      paytm: { configured: paytmConfigured },
      stripe: { configured: stripeConfigured },
    },
  });
});

app.post('/api/payments/create-order', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';

  if (!keyId || !keySecret) {
    res.status(503).json({
      configured: false,
      error: 'Razorpay credentials are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment secrets.',
    });
    return;
  }

  const { amountInr, receiptId, notes } = req.body as {
    amountInr?: number;
    receiptId?: string;
    notes?: Record<string, string>;
  };

  if (typeof amountInr !== 'number' || !Number.isFinite(amountInr) || amountInr <= 0 || amountInr > 1000000) {
    res.status(400).json({ error: 'Valid positive amountInr is required.' });
    return;
  }

  if (typeof receiptId !== 'string' || !/^[a-zA-Z0-9_-]{3,40}$/.test(receiptId)) {
    res.status(400).json({ error: 'Valid alphanumeric receiptId is required.' });
    return;
  }

  try {
    const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const amountPaise = Math.round(amountInr * 100);

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: receiptId,
        notes: {
          ...(notes || {}),
          firebaseUid: req.firebaseUid || '',
        },
      }),
    });

    const data = (await rzpRes.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      receipt?: string;
      error?: { description?: string };
    };

    if (!rzpRes.ok || !data.id) {
      res.status(rzpRes.status || 502).json({
        error: data.error?.description || 'Failed to create Razorpay order.',
      });
      return;
    }

    res.json({
      configured: true,
      razorpayOrderId: data.id,
      amount: data.amount,
      currency: data.currency || 'INR',
      keyId,
    });
  } catch (err) {
    console.error('Razorpay create-order error:', err);
    res.status(500).json({ error: 'Unable to reach Razorpay Orders API.' });
  }
});

app.post('/api/payments/verify-signature', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!keySecret) {
    res.status(503).json({
      verified: false,
      error: 'RAZORPAY_KEY_SECRET is not configured on the server.',
    });
    return;
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };

  if (
    typeof razorpay_order_id !== 'string' ||
    typeof razorpay_payment_id !== 'string' ||
    typeof razorpay_signature !== 'string'
  ) {
    res.status(400).json({ verified: false, error: 'Missing Razorpay verification parameters.' });
    return;
  }

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const sigBuf = Buffer.from(razorpay_signature, 'utf8');
  const expBuf = Buffer.from(expectedSignature, 'utf8');

  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
    return;
  }

  res.json({
    verified: true,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    verifiedAt: new Date().toISOString(),
  });
});

app.post('/api/payments/cashfree/create-order', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
  const appId = process.env.CASHFREE_APP_ID || '';
  const secretKey = process.env.CASHFREE_SECRET_KEY || '';
  const cfEnv = process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox';

  if (!appId || !secretKey) {
    res.status(503).json({
      configured: false,
      error: 'Cashfree credentials are not configured on the server. Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY in environment secrets.',
    });
    return;
  }

  const { amountInr, orderId, customerName, customerEmail, customerPhone } = req.body as {
    amountInr?: number;
    orderId?: string;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
  };

  if (typeof amountInr !== 'number' || !Number.isFinite(amountInr) || amountInr <= 0 || amountInr > 1000000) {
    res.status(400).json({ error: 'Valid positive amountInr is required.' });
    return;
  }
  if (typeof orderId !== 'string' || !/^[a-zA-Z0-9_-]{3,40}$/.test(orderId)) {
    res.status(400).json({ error: 'Valid alphanumeric orderId is required.' });
    return;
  }

  const cleanPhone = (customerPhone || '9999999999').replace(/\D/g, '').slice(-10) || '9999999999';
  const baseUrl =
    cfEnv === 'production'
      ? 'https://api.cashfree.com/pg/orders'
      : 'https://sandbox.cashfree.com/pg/orders';

  try {
    const cfRes = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'x-client-id': appId,
        'x-client-secret': secretKey,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: Number(amountInr.toFixed(2)),
        order_currency: 'INR',
        customer_details: {
          customer_id: req.firebaseUid || orderId,
          customer_name: (customerName || 'Academy Student').slice(0, 100),
          customer_email: (customerEmail || req.firebaseEmail || 'student@example.com').slice(0, 180),
          customer_phone: cleanPhone,
        },
        order_meta: {
          return_url: `${process.env.APP_URL || ''}/checkout?cf_order_id={order_id}`,
        },
      }),
    });

    const data = (await cfRes.json()) as {
      cf_order_id?: string | number;
      order_id?: string;
      payment_session_id?: string;
      message?: string;
    };

    if (!cfRes.ok || !data.payment_session_id) {
      res.status(cfRes.status || 502).json({
        error: data.message || 'Failed to create Cashfree payment order.',
      });
      return;
    }

    res.json({
      configured: true,
      cfOrderId: String(data.cf_order_id || ''),
      orderId: data.order_id || orderId,
      paymentSessionId: data.payment_session_id,
      environment: cfEnv,
    });
  } catch (err) {
    console.error('Cashfree create-order error:', err);
    res.status(500).json({ error: 'Unable to reach Cashfree Payments API.' });
  }
});

app.post('/api/payments/cashfree/verify', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
  const appId = process.env.CASHFREE_APP_ID || '';
  const secretKey = process.env.CASHFREE_SECRET_KEY || '';
  const cfEnv = process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox';

  if (!appId || !secretKey) {
    res.status(503).json({ verified: false, error: 'Cashfree credentials are not configured on the server.' });
    return;
  }

  const { orderId } = req.body as { orderId?: string };
  if (typeof orderId !== 'string' || !/^[a-zA-Z0-9_-]{3,40}$/.test(orderId)) {
    res.status(400).json({ verified: false, error: 'Valid orderId is required.' });
    return;
  }

  const baseUrl =
    cfEnv === 'production'
      ? `https://api.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`
      : `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`;

  try {
    const cfRes = await fetch(baseUrl, {
      method: 'GET',
      headers: {
        'x-client-id': appId,
        'x-client-secret': secretKey,
        'x-api-version': '2023-08-01',
      },
    });

    const data = (await cfRes.json()) as {
      cf_order_id?: string | number;
      order_status?: string;
      message?: string;
    };

    if (!cfRes.ok) {
      res.status(cfRes.status || 502).json({
        verified: false,
        error: data.message || 'Unable to verify Cashfree payment status.',
      });
      return;
    }

    const paid = data.order_status === 'PAID';
    res.json({
      verified: paid,
      orderId,
      cfOrderId: String(data.cf_order_id || ''),
      orderStatus: data.order_status || 'ACTIVE',
      verifiedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Cashfree verify error:', err);
    res.status(500).json({ verified: false, error: 'Failed to verify Cashfree order.' });
  }
});

app.post('/api/payments/enkash/create-order', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
  const mid = process.env.ENKASH_MID || '';
  const secretKey = process.env.ENKASH_SECRET_KEY || '';
  const enkashEnv = process.env.ENKASH_ENV === 'production' ? 'production' : 'sandbox';

  if (!mid || !secretKey) {
    res.status(503).json({
      configured: false,
      error: 'Enkash credentials are not configured on the server. Add ENKASH_MID and ENKASH_SECRET_KEY in environment secrets.',
    });
    return;
  }

  const { amountInr, orderId } = req.body as {
    amountInr?: number;
    orderId?: string;
  };

  if (typeof amountInr !== 'number' || !Number.isFinite(amountInr) || amountInr <= 0 || amountInr > 1000000) {
    res.status(400).json({ error: 'Valid positive amountInr is required.' });
    return;
  }
  if (typeof orderId !== 'string' || !/^[a-zA-Z0-9_-]{3,40}$/.test(orderId)) {
    res.status(400).json({ error: 'Valid alphanumeric orderId is required.' });
    return;
  }

  const checksum = crypto
    .createHmac('sha256', secretKey)
    .update(`${mid}|${orderId}|${amountInr.toFixed(2)}|INR`)
    .digest('hex');

  res.json({
    configured: true,
    orderId,
    environment: enkashEnv,
    checksum,
    gatewayOrderId: `enk_${orderId}`,
  });
});

app.post('/api/payments/webhook', (req: Request, res: Response) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!webhookSecret) {
    res.status(503).json({ error: 'Webhook secret not configured.' });
    return;
  }

  const signature = req.headers['x-razorpay-signature'];
  if (typeof signature !== 'string' || !Buffer.isBuffer(req.body)) {
    res.status(400).json({ error: 'Invalid webhook payload or signature.' });
    return;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(req.body)
    .digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');

  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(400).json({ error: 'Invalid Razorpay webhook signature.' });
    return;
  }

  res.json({ received: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Professional's Academy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
