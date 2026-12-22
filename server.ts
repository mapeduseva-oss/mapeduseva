import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response, NextFunction } from 'express';
import nodemailer from 'nodemailer';
import {
  App as AdminApp,
  applicationDefault,
  getApp,
  getApps,
  initializeApp as initializeAdminApp,
} from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', true);

interface FirebaseClientConfigFile {
  apiKey?: string;
  projectId?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): FirebaseClientConfigFile | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    return JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseClientConfigFile;
  } catch {
    return null;
  }
}

function getOrInitAdminApp(): AdminApp | null {
  if (getApps().length > 0) {
    return getApp();
  }
  const cfg = loadFirebaseAppletConfig();
  if (!cfg?.projectId || cfg.projectId === 'remixed-project-id') {
    return null;
  }
  return initializeAdminApp({
    credential: applicationDefault(),
    projectId: cfg.projectId,
  });
}

// Initialize Firebase Admin SDK once at server startup using Application Default Credentials
const adminAppInstance = getOrInitAdminApp();

// Explicit origin allowlist for API requests (supports static GitHub Pages + APP_URL + localhost)
function getAllowedOrigins(req: Request): Set<string> {
  const allowed = new Set<string>([
    'https://mapeduseva-oss.github.io',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }
  const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  for (const origin of extraOrigins) {
    try {
      allowed.add(new URL(origin).origin);
    } catch {
      // Ignore invalid origin entries
    }
  }
  const hostHeader = req.get('x-forwarded-host') || req.get('host');
  const protoHeader = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
  if (hostHeader) {
    allowed.add(`${protoHeader}://${hostHeader}`);
  }
  return allowed;
}

app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  if (origin) {
    const allowedOrigins = getAllowedOrigins(req);
    if (allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// Raw body capture for Razorpay webhook signature verification
app.use(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' })
);

app.use(express.json({ limit: '1mb' }));

interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
  firebaseEmail?: string;
  firebaseIdToken?: string;
}

// Verify Firebase ID token via Firebase Admin SDK first (verifyIdToken requires no IAM), falling back to Identity Toolkit lookup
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
    const adminApp = getOrInitAdminApp();
    if (adminApp) {
      try {
        const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken);
        if (decoded?.uid) {
          req.firebaseUid = decoded.uid;
          req.firebaseEmail = decoded.email;
          req.firebaseIdToken = idToken;
          next();
          return;
        }
      } catch {
        // Fall through to REST lookup check
      }
    }

    const firebaseConfig = loadFirebaseAppletConfig();
    if (!firebaseConfig?.apiKey) {
      res.status(503).json({ error: 'Firebase configuration unavailable on server.' });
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
    req.firebaseIdToken = idToken;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(500).json({ error: 'Failed to verify user authentication.' });
  }
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'mapeduseva@gmail.com';
const ALLOWED_PDF_ADMIN_ROLES = new Set(['super_admin', 'admin', 'course_manager', 'cms_manager']);

async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requireFirebaseAuth(req, res, async () => {
    const email = (req.firebaseEmail || '').trim().toLowerCase();
    if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
      next();
      return;
    }

    const cfg = loadFirebaseAppletConfig();
    const uid = req.firebaseUid;
    const token = req.firebaseIdToken;
    if (!cfg?.projectId || !uid || !token) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }

    const dbId = cfg.firestoreDatabaseId || '(default)';
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(dbId)}/documents`;
    try {
      const [userDocRes, adminDocRes] = await Promise.all([
        fetch(`${baseUrl}/users/${encodeURIComponent(uid)}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/admins/${encodeURIComponent(uid)}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const checkRole = (docJson: { fields?: Record<string, { stringValue?: string }> } | null): boolean => {
        if (!docJson?.fields) return false;
        const role = String(docJson.fields.role?.stringValue || '').toLowerCase();
        const status = String(docJson.fields.status?.stringValue || 'active').toLowerCase();
        return ALLOWED_PDF_ADMIN_ROLES.has(role) && status !== 'suspended';
      };

      const userJson = userDocRes.ok ? ((await userDocRes.json()) as { fields?: Record<string, { stringValue?: string }> }) : null;
      const adminJson = adminDocRes.ok ? ((await adminDocRes.json()) as { fields?: Record<string, { stringValue?: string }> }) : null;

      if (checkRole(adminJson) || checkRole(userJson)) {
        next();
        return;
      }

      res.status(403).json({ error: 'Administrator privileges required to manage PDF documents.' });
    } catch (err) {
      console.error('Admin role verification error:', err);
      res.status(403).json({ error: 'Unable to verify administrator privileges.' });
    }
  });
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

function sanitizeHttpUrlForEmail(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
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

function getHostingerResetMailConfig() {
  const hostingerUser = (process.env.HOSTINGER_SMTP_USER || '').trim();
  const hostingerPass = (process.env.HOSTINGER_SMTP_PASS || '').trim();
  const fallbackHost = (process.env.SMTP_HOST || '').trim();
  const useFallbackHostinger =
    !hostingerUser &&
    Boolean(process.env.SMTP_USER && process.env.SMTP_PASS) &&
    fallbackHost.includes('hostinger');

  const host = (
    process.env.HOSTINGER_SMTP_HOST ||
    (useFallbackHostinger ? fallbackHost : '') ||
    'smtp.hostinger.com'
  ).trim();
  const port =
    Number(
      process.env.HOSTINGER_SMTP_PORT ||
        (useFallbackHostinger ? process.env.SMTP_PORT : '')
    ) || 465;
  const secure =
    process.env.HOSTINGER_SMTP_SECURE !== undefined
      ? process.env.HOSTINGER_SMTP_SECURE !== 'false'
      : useFallbackHostinger && process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE !== 'false'
      : port === 465;

  const user = hostingerUser || (useFallbackHostinger ? (process.env.SMTP_USER || '').trim() : '');
  const pass = hostingerPass || (useFallbackHostinger ? (process.env.SMTP_PASS || '').trim() : '');
  const fromEmail = (
    process.env.HOSTINGER_FROM_EMAIL ||
    user ||
    'no-reply@mapeduseva.co.in'
  ).trim();

  return {
    configured: Boolean(host && user && pass),
    host,
    port,
    secure,
    user,
    pass,
    fromEmail,
    senderName: 'MAP EduSeva Team',
  };
}

// Sliding-window rate limiter for password reset requests (protects SMTP & Firebase Auth quota)
const resetRateBuckets = new Map<string, number[]>();
function isResetRateLimited(key: string, maxRequests = 5, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const recent = (resetRateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    resetRateBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  resetRateBuckets.set(key, recent);
  if (resetRateBuckets.size > 2000) {
    for (const [k, list] of resetRateBuckets.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) {
        resetRateBuckets.delete(k);
      }
    }
  }
  return false;
}

function resolveSafeResetContinueUrl(rawContinueUrl: unknown, req: Request): string {
  const allowedOrigins = getAllowedOrigins(req);
  if (typeof rawContinueUrl === 'string' && rawContinueUrl.trim()) {
    try {
      const parsed = new URL(rawContinueUrl.trim());
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        allowedOrigins.has(parsed.origin)
      ) {
        return parsed.toString();
      }
    } catch {
      // Fall back to server origin
    }
  }
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (appUrl) {
    return `${appUrl}/reset-password`;
  }
  const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim().toLowerCase();
  const safeProto = rawProto === 'http' ? 'http' : 'https';
  if (rawHost && /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost)) {
    return `${safeProto}://${rawHost}/reset-password`;
  }
  return 'https://mapeduseva-oss.github.io/mapeduseva/#/reset-password';
}

function buildPasswordResetHtml(recipientEmail: string, resetLink: string): string {
  const validatedLink = sanitizeHttpUrlForEmail(resetLink) || 'https://mapeduseva-oss.github.io/mapeduseva/#/reset-password';
  const safeResetUrl = escapeHtml(validatedLink);
  const safeEmail = escapeHtml(recipientEmail);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your MAP EduSeva Password</title>
</head>
<body style="margin:0;padding:0;background-color:#EFF6FF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EFF6FF;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #DBEAFE;box-shadow:0 8px 24px rgba(11,31,58,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#0B1F3A 0%,#1D4ED8 100%);padding:28px 32px;text-align:left;border-bottom:4px solid #3B82F6;">
              <p style="margin:0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#BFDBFE;font-weight:700;">
                MAP EduSeva · Professional's Academy
              </p>
              <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;color:#FFFFFF;font-weight:800;">
                Reset Your Password
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;background-color:#FFFFFF;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1E293B;">
                Hello,
              </p>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#334155;">
                We received a request to reset the password for your <strong>MAP EduSeva</strong> account (<strong>${safeEmail}</strong>). Click the button below to choose a new password securely.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:28px 0;">
                <tr>
                  <td align="center">
                    <a href="${safeResetUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#1D4ED8;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;letter-spacing:0.6px;padding:15px 30px;border-radius:10px;border:1px solid #1E40AF;">
                      CLICK HERE TO RESET PASSWORD
                    </a>
                  </td>
                </tr>
              </table>
              <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px 18px;margin-top:8px;">
                <p style="margin:0;font-size:13px;line-height:1.55;color:#475569;">
                  For your security, this password-reset button is valid for a limited time and can only be used once. If you did not request a password reset, you can safely ignore this email—your account password will remain unchanged.
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#F1F5F9;padding:18px 32px;border-top:1px solid #E2E8F0;text-align:center;">
              <p style="margin:0;font-size:12px;color:#475569;font-weight:600;">
                MAP EduSeva Team
              </p>
              <p style="margin:4px 0 0;font-size:11px;color:#64748B;">
                Professional's Academy · A Unit of M.A.P. Enterprises
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

app.get('/api/email/status', (_req: Request, res: Response) => {
  const welcomeCfg = getMailConfig();
  const resetCfg = getHostingerResetMailConfig();
  const adminReady = Boolean(getOrInitAdminApp());
  res.json({
    configured: welcomeCfg.configured,
    fromEmail: welcomeCfg.fromEmail,
    host: welcomeCfg.host,
    port: welcomeCfg.port,
    passwordReset: {
      adminSdkReady: adminReady,
      smtpConfigured: resetCfg.configured,
      host: resetCfg.host,
      port: resetCfg.port,
      fromEmail: resetCfg.fromEmail,
      senderName: resetCfg.senderName,
    },
  });
});

app.post('/api/auth/password-reset', async (req: Request, res: Response) => {
  const rawEmail = (req.body as { email?: unknown; continueUrl?: unknown })?.email;
  const rawContinueUrl = (req.body as { email?: unknown; continueUrl?: unknown })?.continueUrl;

  if (typeof rawEmail !== 'string') {
    res.status(400).json({ error: 'A valid email address is required.' });
    return;
  }

  const trimmedEmail = rawEmail.trim().toLowerCase();
  if (
    !trimmedEmail ||
    trimmedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
  ) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  if (isResetRateLimited(`ip:${clientIp}`, 10) || isResetRateLimited(`email:${trimmedEmail}`, 5)) {
    res.status(429).json({
      error: 'Too many password reset attempts. Please wait a few minutes and try again.',
    });
    return;
  }

  const adminApp = getOrInitAdminApp();
  if (!adminApp) {
    res.status(503).json({
      error: 'Firebase Admin SDK is not initialized on the server.',
    });
    return;
  }

  const mailCfg = getHostingerResetMailConfig();
  if (!mailCfg.configured) {
    res.status(503).json({
      error:
        'Hostinger SMTP credentials are not configured on the server. Set HOSTINGER_SMTP_USER and HOSTINGER_SMTP_PASS in server secrets.',
    });
    return;
  }

  const safeContinueUrl = resolveSafeResetContinueUrl(rawContinueUrl, req);

  let resetLink = '';
  try {
    const adminAuth = getAdminAuth(adminApp);
    try {
      resetLink = await adminAuth.generatePasswordResetLink(trimmedEmail, {
        url: safeContinueUrl,
        handleCodeInApp: false,
      });
    } catch (linkErr) {
      const code = (linkErr as { code?: string })?.code || '';
      if (
        code === 'auth/unauthorized-continue-uri' ||
        code === 'auth/invalid-continue-uri'
      ) {
        resetLink = await adminAuth.generatePasswordResetLink(trimmedEmail);
      } else {
        throw linkErr;
      }
    }
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);

    // Prevent user enumeration: return uniform success if no Firebase user exists for this email
    if (code === 'auth/user-not-found') {
      res.json({
        sent: true,
        message: 'If an account exists for this email address, password reset instructions have been sent.',
      });
      return;
    }

    if (
      msg.includes('PERMISSION_DENIED') ||
      msg.includes('403') ||
      code === 'auth/insufficient-permission'
    ) {
      console.error('Firebase Admin generatePasswordResetLink IAM error:', msg);
      res.status(500).json({
        error:
          'Backend service account lacks Firebase Auth Admin permission (roles/firebaseauth.admin) on this Firebase project.',
      });
      return;
    }

    console.error('Firebase Admin generatePasswordResetLink error:', err);
    res.status(500).json({ error: 'Unable to generate password reset link. Please try again.' });
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: mailCfg.host,
      port: mailCfg.port,
      secure: mailCfg.secure,
      auth: {
        user: mailCfg.user,
        pass: mailCfg.pass,
      },
    });

    const html = buildPasswordResetHtml(trimmedEmail, resetLink);
    const subject = 'Reset Your MAP EduSeva Password';

    const info = await transporter.sendMail({
      from: `"${mailCfg.senderName}" <${mailCfg.fromEmail}>`,
      replyTo: mailCfg.fromEmail,
      to: trimmedEmail,
      subject,
      text: `Hello,\n\nWe received a request to reset your MAP EduSeva password. Please open the HTML version of this email and click "CLICK HERE TO RESET PASSWORD".\n\nIf you did not request a password reset, you can safely ignore this message.\n\nMAP EduSeva Team`,
      html,
    });

    res.json({
      sent: true,
      message: 'Password reset email sent. Please check your inbox and spam folder.',
      messageId: info.messageId,
    });
  } catch (smtpErr) {
    console.error('Hostinger SMTP password reset dispatch failed:', smtpErr);
    res.status(502).json({
      error: 'Failed to send password reset email via Hostinger SMTP. Check SMTP host, port, and credentials.',
    });
  }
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
    const dashboardLink = appUrl ? sanitizeHttpUrlForEmail(`${appUrl}/student/dashboard`) : '';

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

// =========================================================================
// Protected PDF Management & Access-Mode Enforcement (/api/pdfs/*)
// =========================================================================
const PDF_STORAGE_DIR = path.resolve(__dirname, 'data', 'protected_pdfs');
const PDF_ID_RE = /^pdf_[a-z0-9]{8,32}$/;
const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

interface StoredPdfMeta {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  uploadedAt: string;
  accessMode: 'view_only' | 'view_download';
  uploadedBy: string;
}

function ensurePdfStorageDir(): void {
  if (!fs.existsSync(PDF_STORAGE_DIR)) {
    fs.mkdirSync(PDF_STORAGE_DIR, { recursive: true });
  }
}

function sanitizePdfFilename(raw: unknown): string {
  const base = path.basename(String(raw || 'document.pdf'))
    .replace(/[\r\n"\\/:*?<>|]+/g, '_')
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 140);
  if (!base) return 'document.pdf';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

function resolvePdfPaths(id: string): { pdfPath: string; metaPath: string } | null {
  if (!PDF_ID_RE.test(id)) return null;
  const pdfPath = path.resolve(PDF_STORAGE_DIR, `${id}.pdf`);
  const metaPath = path.resolve(PDF_STORAGE_DIR, `${id}.json`);
  if (!pdfPath.startsWith(PDF_STORAGE_DIR + path.sep) || !metaPath.startsWith(PDF_STORAGE_DIR + path.sep)) {
    return null;
  }
  return { pdfPath, metaPath };
}

app.post(
  '/api/pdfs/upload',
  express.json({ limit: '36mb' }),
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { fileName, mimeType, base64Data, accessMode } = (req.body || {}) as {
        fileName?: string;
        mimeType?: string;
        base64Data?: string;
        accessMode?: string;
      };

      if (typeof base64Data !== 'string' || !base64Data.trim()) {
        res.status(400).json({ error: 'PDF base64Data is required.' });
        return;
      }

      const safeName = sanitizePdfFilename(fileName);
      if (mimeType && mimeType !== 'application/pdf' && mimeType !== 'application/octet-stream') {
        res.status(400).json({ error: 'Only PDF documents (application/pdf) are accepted.' });
        return;
      }

      const stripped = base64Data.replace(/^data:application\/pdf[^,]*,/i, '').replace(/\s+/g, '');
      const pdfBuf = Buffer.from(stripped, 'base64');

      if (pdfBuf.length < 8 || pdfBuf.length > MAX_PDF_BYTES) {
        res.status(400).json({ error: 'PDF file must be between 8 bytes and 25 MB.' });
        return;
      }

      // Verify PDF file signature (%PDF-)
      const magic = pdfBuf.subarray(0, 5).toString('ascii');
      if (magic !== '%PDF-') {
        res.status(400).json({ error: 'Invalid PDF file signature. Upload a genuine PDF document.' });
        return;
      }

      ensurePdfStorageDir();
      const id = `pdf_${crypto.randomBytes(8).toString('hex')}`;
      const paths = resolvePdfPaths(id);
      if (!paths) {
        res.status(500).json({ error: 'Unable to allocate PDF storage path.' });
        return;
      }

      const normalizedAccess: 'view_only' | 'view_download' =
        accessMode === 'view_only' ? 'view_only' : 'view_download';
      const meta: StoredPdfMeta = {
        id,
        fileName: safeName,
        fileSizeBytes: pdfBuf.length,
        uploadedAt: new Date().toISOString(),
        accessMode: normalizedAccess,
        uploadedBy: req.firebaseUid || req.firebaseEmail || 'admin',
      };

      fs.writeFileSync(paths.pdfPath, pdfBuf);
      fs.writeFileSync(paths.metaPath, JSON.stringify(meta, null, 2), 'utf-8');

      res.status(201).json({
        id: meta.id,
        url: `/api/pdfs/${meta.id}`,
        fileName: meta.fileName,
        fileSizeBytes: meta.fileSizeBytes,
        uploadedAt: meta.uploadedAt,
        accessMode: meta.accessMode,
      });
    } catch (err) {
      console.error('PDF upload error:', err);
      res.status(500).json({ error: 'Failed to store PDF document on server.' });
    }
  }
);

app.get('/api/pdfs/:id', (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  const paths = resolvePdfPaths(id);
  if (!paths || !fs.existsSync(paths.pdfPath) || !fs.existsSync(paths.metaPath)) {
    res.status(404).json({ error: 'PDF document not found.' });
    return;
  }

  let meta: StoredPdfMeta;
  try {
    meta = JSON.parse(fs.readFileSync(paths.metaPath, 'utf-8')) as StoredPdfMeta;
  } catch {
    res.status(500).json({ error: 'Unable to read PDF metadata.' });
    return;
  }

  const wantsDownload = req.query.download === '1' || req.query.download === 'true';
  const safeName = sanitizePdfFilename(meta.fileName);

  if (wantsDownload && meta.accessMode === 'view_only') {
    res.status(403).json({
      error: 'Download is disabled for this View Only document.',
      accessMode: 'view_only',
    });
    return;
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (wantsDownload) {
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
  } else {
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    if (meta.accessMode === 'view_only') {
      res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      res.setHeader('X-Robots-Tag', 'noindex, noarchive');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=300');
    }
  }

  const stream = fs.createReadStream(paths.pdfPath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to stream PDF document.' });
    }
  });
  stream.pipe(res);
});

app.patch('/api/pdfs/:id/access', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id || '');
  const paths = resolvePdfPaths(id);
  if (!paths || !fs.existsSync(paths.metaPath)) {
    res.status(404).json({ error: 'PDF document not found.' });
    return;
  }

  const { accessMode } = (req.body || {}) as { accessMode?: string };
  if (accessMode !== 'view_only' && accessMode !== 'view_download') {
    res.status(400).json({ error: 'accessMode must be "view_only" or "view_download".' });
    return;
  }

  try {
    const meta = JSON.parse(fs.readFileSync(paths.metaPath, 'utf-8')) as StoredPdfMeta;
    meta.accessMode = accessMode;
    fs.writeFileSync(paths.metaPath, JSON.stringify(meta, null, 2), 'utf-8');
    res.json({ id: meta.id, accessMode: meta.accessMode });
  } catch (err) {
    console.error('PDF access update error:', err);
    res.status(500).json({ error: 'Failed to update PDF access mode.' });
  }
});

app.delete('/api/pdfs/:id', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id || '');
  const paths = resolvePdfPaths(id);
  if (!paths) {
    res.status(400).json({ error: 'Invalid PDF identifier.' });
    return;
  }

  try {
    if (fs.existsSync(paths.pdfPath)) fs.unlinkSync(paths.pdfPath);
    if (fs.existsSync(paths.metaPath)) fs.unlinkSync(paths.metaPath);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('PDF delete error:', err);
    res.status(500).json({ error: 'Failed to remove PDF document.' });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 still calls transport.connect(...) on port 24678 inside /@vite/client even with hmr:false / ws:false.
    // Skip only that unreachable socket connect in dev middleware mode while keeping style/overlay exports intact.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (!transformed?.code) {
          next();
          return;
        }
        const patched = transformed.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in dev middleware mode */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch {
        next();
      }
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
