import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileDown,
  Landmark,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { EmailVerificationGate } from '../../components/EmailVerificationGate';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthModal } from '../../contexts/AuthModalContext';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import { createPendingOrderAndPayment, makeId } from '../../services/firestoreService';
import {
  calculateOrderGst,
  createServerCashfreeOrder,
  createServerEnkashOrder,
  createServerRazorpayOrder,
  formatINR,
  getPaymentGatewayConfig,
  loadCashfreeCheckoutScript,
  loadRazorpayCheckoutScript,
  type RazorpayConfigResponse,
  verifyServerCashfreeOrder,
  verifyServerRazorpaySignature,
} from '../../services/paymentService';
import { generateInvoicePdf } from '../../services/pdfService';
import type { Order, PaymentGatewayConfig } from '../../types/academy';
import {
  CHECKOUT_CONFIRMATION_KEY,
  CHECKOUT_SESSION_KEY,
  type CheckoutSessionDraft,
  type ConfirmedReceiptState,
} from './CheckoutPage';

type PaymentModeId =
  | 'upi'
  | 'card'
  | 'netbanking'
  | 'wallet'
  | 'emi'
  | 'bank_transfer';

const MODE_DEFINITIONS: Array<{
  id: PaymentModeId;
  matchKeys: string[];
  label: string;
  subtitle: string;
}> = [
  {
    id: 'upi',
    matchKeys: ['upi'],
    label: 'UPI / QR',
    subtitle: 'GPay, PhonePe, Paytm, BHIM',
  },
  {
    id: 'card',
    matchKeys: ['card', 'credit', 'debit'],
    label: 'Debit / Credit Card',
    subtitle: 'Visa, Mastercard, RuPay, Amex',
  },
  {
    id: 'netbanking',
    matchKeys: ['netbanking', 'net banking'],
    label: 'NetBanking',
    subtitle: 'SBI, HDFC, ICICI, Axis & 50+ Banks',
  },
  {
    id: 'wallet',
    matchKeys: ['wallet'],
    label: 'Wallets',
    subtitle: 'Paytm, PhonePe, Amazon Pay',
  },
  {
    id: 'emi',
    matchKeys: ['emi', 'pay later'],
    label: 'EMI / Pay Later',
    subtitle: 'Monthly installments & Pay Later',
  },
  {
    id: 'bank_transfer',
    matchKeys: ['bank transfer', 'neft', 'imps', 'rtgs'],
    label: 'Bank Transfer (NEFT / IMPS)',
    subtitle: 'Direct account remittance',
  },
];

const POPULAR_BANKS = [
  'State Bank of India (SBI)',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank (PNB)',
  'Bank of Baroda',
  'Canara Bank',
  'Union Bank of India',
  'IndusInd Bank',
  'IDFC First Bank',
  'Other Indian Bank',
];

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm UPI', 'BHIM / Bank App', 'Enter UPI ID'];
const WALLET_PROVIDERS = ['PhonePe Wallet', 'Paytm Wallet', 'Amazon Pay', 'Mobikwik', 'Freecharge'];
const CARD_NETWORKS = ['Visa', 'Mastercard', 'RuPay', 'American Express', 'Corporate Card'];
const EMI_PROVIDERS = [
  'Credit Card EMI',
  'Debit Card EMI',
  'Simpl Pay Later',
  'LazyPay',
  'ICICI PayLater',
];

function sanitizeExternalUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function ModeIcon({ id }: { id: PaymentModeId }) {
  if (id === 'upi') return <Smartphone className="w-4 h-4" />;
  if (id === 'card') return <CreditCard className="w-4 h-4" />;
  if (id === 'netbanking') return <Landmark className="w-4 h-4" />;
  if (id === 'wallet') return <Wallet className="w-4 h-4" />;
  if (id === 'emi') return <CalendarClock className="w-4 h-4" />;
  return <Building2 className="w-4 h-4" />;
}

export function CheckoutPaymentPage() {
  const { firebaseUser, role, isEmailVerified } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { items, clearCart } = useCart();
  const { settings } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const draft: CheckoutSessionDraft | null = useMemo(() => {
    const stateDraft = location.state as CheckoutSessionDraft | null;
    if (stateDraft && stateDraft.selectedGatewayId) return stateDraft;
    try {
      const raw = sessionStorage.getItem(CHECKOUT_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as CheckoutSessionDraft;
    } catch {
      return null;
    }
  }, [location.state]);

  const [serverConfig, setServerConfig] = useState<RazorpayConfigResponse | null>(null);
  const [selectedMode, setSelectedMode] = useState<PaymentModeId>('upi');

  // Mode-specific detail fields (PCI-DSS safe: never collect full PAN or CVV)
  const [upiApp, setUpiApp] = useState(UPI_APPS[0]);
  const [studentUpiId, setStudentUpiId] = useState('');
  const [cardHolderName, setCardHolderName] = useState(draft?.studentName || '');
  const [cardNetwork, setCardNetwork] = useState(CARD_NETWORKS[0]);
  const [cardLast4, setCardLast4] = useState('');
  const [selectedBank, setSelectedBank] = useState(POPULAR_BANKS[0]);
  const [bankAccountHolder, setBankAccountHolder] = useState(draft?.studentName || '');
  const [walletProvider, setWalletProvider] = useState(WALLET_PROVIDERS[0]);
  const [walletMobile, setWalletMobile] = useState(draft?.studentMobile || '');
  const [emiProvider, setEmiProvider] = useState(EMI_PROVIDERS[0]);
  const [emiMonths, setEmiMonths] = useState<number>(3);
  const [transferChannel, setTransferChannel] = useState<'IMPS' | 'NEFT' | 'RTGS'>('IMPS');
  const [remitterBank, setRemitterBank] = useState('');
  const [transactionRef, setTransactionRef] = useState('');

  const [copiedUpi, setCopiedUpi] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getPaymentGatewayConfig()
      .then(setServerConfig)
      .catch(() => setServerConfig(null));
  }, []);

  const enabledGateways: PaymentGatewayConfig[] = useMemo(() => {
    const configured = (settings.paymentGateways || []).filter((g) => g.enabled !== false);
    if (configured.length > 0) return configured;
    return [
      {
        id: 'gw-fallback-upi',
        provider: 'manual_upi',
        displayName: 'UPI / Bank Transfer',
        description: 'Pay directly via UPI or Bank NEFT/IMPS and submit UTR reference.',
        enabled: true,
        isDefault: true,
        environment: 'production',
        supportedMethods: ['UPI', 'Bank Transfer'],
      },
    ];
  }, [settings.paymentGateways]);

  const selectedGateway = useMemo(() => {
    if (!draft?.selectedGatewayId) return enabledGateways[0];
    return enabledGateways.find((g) => g.id === draft.selectedGatewayId) || enabledGateways[0];
  }, [enabledGateways, draft?.selectedGatewayId]);

  const availableModes = useMemo(() => {
    if (!selectedGateway) return MODE_DEFINITIONS.slice(0, 3);
    if (selectedGateway.provider === 'manual_upi') {
      return MODE_DEFINITIONS.filter((m) => m.id === 'upi' || m.id === 'bank_transfer');
    }
    if (selectedGateway.provider === 'bank_transfer') {
      return MODE_DEFINITIONS.filter((m) => m.id === 'bank_transfer');
    }

    const supported = (selectedGateway.supportedMethods || []).map((s) => s.toLowerCase());
    if (supported.length === 0) return MODE_DEFINITIONS;

    const matched = MODE_DEFINITIONS.filter((def) =>
      def.matchKeys.some((k) => supported.some((s) => s.includes(k)))
    );
    return matched.length > 0 ? matched : MODE_DEFINITIONS.slice(0, 4);
  }, [selectedGateway]);

  useEffect(() => {
    if (availableModes.length > 0 && !availableModes.some((m) => m.id === selectedMode)) {
      setSelectedMode(availableModes[0].id);
    }
  }, [availableModes, selectedMode]);

  const isGatewayServerReady = useMemo(() => {
    if (!selectedGateway || !serverConfig) return false;
    if (selectedGateway.provider === 'razorpay') {
      return Boolean(serverConfig.gateways?.razorpay?.configured ?? serverConfig.razorpayConfigured);
    }
    if (selectedGateway.provider === 'cashfree') {
      return Boolean(serverConfig.gateways?.cashfree?.configured);
    }
    if (selectedGateway.provider === 'enkash') {
      return Boolean(serverConfig.gateways?.enkash?.configured);
    }
    return false;
  }, [selectedGateway, serverConfig]);

  const liveModalCheckoutSupported =
    isGatewayServerReady &&
    (selectedGateway?.provider === 'razorpay' || selectedGateway?.provider === 'cashfree');

  if (!draft || items.length === 0) {
    return (
      <PublicLayout>
        <SeoHead
          title={`Payment Details | ${settings.siteName}`}
          description={`Enter payment mode details at ${settings.siteName}.`}
          canonicalPath="/checkout/payment"
          noIndex
        />
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <Wallet className="w-10 h-10 mx-auto text-slate-400" />
          <h1 className="text-xl font-bold font-display text-slate-900 dark:text-white">
            No active checkout session found
          </h1>
          <p className="text-xs text-slate-500">
            Please review your cart, fill in your billing details, and select a payment gateway first.
          </p>
          <Link
            to="/checkout"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
          >
            Return to Checkout
          </Link>
        </div>
      </PublicLayout>
    );
  }

  if (firebaseUser && role === 'student' && !isEmailVerified) {
    return (
      <PublicLayout>
        <SeoHead
          title={`Verify Email to Complete Payment | ${settings.siteName}`}
          description="Email verification is required before completing course payment."
          canonicalPath="/checkout/payment"
          noIndex
        />
        <div className="max-w-md mx-auto px-4 py-14">
          <div className="p-7 rounded-2xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 shadow-lg space-y-5">
            <EmailVerificationGate email={firebaseUser.email} />
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
              <Link to="/checkout" className="text-xs font-semibold text-[#1D4ED8] hover:underline">
                Return to Checkout
              </Link>
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const subtotal = items.reduce((sum, i) => sum + i.discountedPrice, 0);
  const discount = draft.discount || 0;
  const discountedBase = Math.max(0, subtotal - discount);
  const gstCalc = calculateOrderGst({
    discountedBase,
    gstEnabled: settings.gstEnabled,
    gstRate: settings.gstRate,
    gstMode: settings.gstMode,
  });
  const gstEnabled = gstCalc.gstEnabled;
  const gstRate = gstCalc.gstRate;
  const gstMode = gstCalc.gstMode;
  const tax = gstCalc.tax;
  const taxableValue = gstCalc.taxableAmount;
  const totalAmount = gstCalc.totalAmount;
  const sellerGstin = (settings.gstin || '').trim().toUpperCase();
  const sacCode = (settings.gstSacCode || '999293').trim();

  const activeModeMeta =
    availableModes.find((m) => m.id === selectedMode) || availableModes[0];

  const getFormattedPaymentMethodLabel = (): string => {
    const gwName = selectedGateway?.displayName || 'Gateway';
    switch (selectedMode) {
      case 'upi':
        return `${gwName} — UPI (${upiApp})`.slice(0, 60);
      case 'card':
        return `${gwName} — ${cardNetwork}${cardLast4 ? ` ••${cardLast4}` : ''}`.slice(0, 60);
      case 'netbanking':
        return `${gwName} — NetBanking (${selectedBank})`.slice(0, 60);
      case 'wallet':
        return `${gwName} — ${walletProvider}`.slice(0, 60);
      case 'emi':
        return `${gwName} — ${emiProvider} (${emiMonths}m)`.slice(0, 60);
      case 'bank_transfer':
        return `${gwName} — ${transferChannel} Transfer`.slice(0, 60);
    }
  };

  const handleCopyUpi = async (upiId: string) => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const finalizeConfirmation = async (receipt: ConfirmedReceiptState) => {
    sessionStorage.setItem(CHECKOUT_CONFIRMATION_KEY, JSON.stringify(receipt));
    sessionStorage.removeItem(CHECKOUT_SESSION_KEY);
    await clearCart();
    navigate('/checkout/confirmation', { state: receipt });
  };

  const handleCompletePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firebaseUser) {
      openAuthModal('login', '/checkout/payment');
      return;
    }

    if (role === 'student' && !isEmailVerified) {
      setError('Please verify your email address before completing payment.');
      return;
    }

    if (!selectedGateway) {
      setError('Payment gateway configuration missing. Please go back and select a gateway.');
      return;
    }

    if (totalAmount <= 0 || items.some((i) => i.discountedPrice <= 0)) {
      setError('Complete payment of a valid course fee is required before enrollment.');
      return;
    }

    // Basic mode-detail validation
    if (!liveModalCheckoutSupported) {
      if (selectedMode === 'upi' && !studentUpiId.trim() && !selectedGateway.upiId && !transactionRef.trim()) {
        setError('Please enter your UPI ID or Transaction / UTR Reference ID.');
        return;
      }
      if (selectedMode === 'card' && !cardHolderName.trim()) {
        setError('Please enter Cardholder Name.');
        return;
      }
      if (selectedMode === 'netbanking' && !bankAccountHolder.trim()) {
        setError('Please enter Account Holder Name for NetBanking.');
        return;
      }
      if (selectedMode === 'wallet' && !walletMobile.trim()) {
        setError('Please enter your registered Wallet Mobile Number.');
        return;
      }
      if (!transactionRef.trim()) {
        setError(
          `Please complete your ${activeModeMeta.label} payment and enter the Transaction / UTR Reference ID.`
        );
        return;
      }
    }

    setProcessing(true);
    const orderId = makeId('ord');
    const modeLabel = getFormattedPaymentMethodLabel();

    try {
      // 1. Live Razorpay Modal
      if (selectedGateway.provider === 'razorpay' && isGatewayServerReady) {
        const scriptOk = await loadRazorpayCheckoutScript();
        if (!scriptOk) throw new Error('Could not load Razorpay Checkout script.');

        const rzpOrder = await createServerRazorpayOrder(totalAmount, orderId, {
          studentEmail: draft.studentEmail,
          preferredMode: selectedMode,
        });

        await createPendingOrderAndPayment({
          orderId,
          studentId: firebaseUser.uid,
          studentName: draft.studentName,
          studentEmail: draft.studentEmail,
          studentMobile: draft.studentMobile,
          billingAddress: draft.billingAddress,
          items,
          subtotal,
          discount,
          tax,
          taxableAmount: taxableValue,
          gstRate,
          gstMode,
          gstEnabled,
          sellerGstin,
          sacCode,
          totalAmount,
          couponCode: draft.couponCode,
          gateway: 'razorpay',
          paymentMethod: modeLabel,
          gatewayOrderId: rzpOrder.razorpayOrderId,
        });

        const RazorpayCtor = (window as unknown as { Razorpay: any }).Razorpay;
        const rzp = new RazorpayCtor({
          key: rzpOrder.keyId,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          name: settings.siteName,
          description: items.map((i) => i.title).join(', ').slice(0, 200),
          order_id: rzpOrder.razorpayOrderId,
          prefill: {
            name: draft.studentName,
            email: draft.studentEmail,
            contact: draft.studentMobile,
            vpa: selectedMode === 'upi' ? studentUpiId.trim() : undefined,
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verification = await verifyServerRazorpaySignature(response);
              const orderObj: Order = {
                orderId,
                studentId: firebaseUser.uid,
                studentName: draft.studentName,
                studentEmail: draft.studentEmail,
                studentMobile: draft.studentMobile,
                billingAddress: draft.billingAddress,
                items,
                subtotal,
                discount,
                tax,
                taxableAmount: taxableValue,
                gstRate,
                gstMode,
                gstEnabled,
                sellerGstin,
                sacCode,
                totalAmount,
                couponCode: draft.couponCode,
                paymentStatus: 'paid',
                orderStatus: 'completed',
                createdAt: null,
                updatedAt: null,
              };
              await finalizeConfirmation({
                order: orderObj,
                verifiedPaymentRef: verification.razorpayPaymentId,
                usedGatewayLabel: selectedGateway.displayName,
                usedModeLabel: modeLabel,
              });
            } catch (err) {
              setError(
                err instanceof Error ? err.message : 'Payment signature verification failed.'
              );
            } finally {
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => setProcessing(false),
          },
        });
        rzp.open();
        return;
      }

      // 2. Live Cashfree PG Modal
      if (selectedGateway.provider === 'cashfree' && isGatewayServerReady) {
        const scriptOk = await loadCashfreeCheckoutScript();
        if (!scriptOk) throw new Error('Could not load Cashfree Checkout SDK.');

        const cfOrder = await createServerCashfreeOrder({
          amountInr: totalAmount,
          orderId,
          customerName: draft.studentName,
          customerEmail: draft.studentEmail,
          customerPhone: draft.studentMobile,
        });

        await createPendingOrderAndPayment({
          orderId,
          studentId: firebaseUser.uid,
          studentName: draft.studentName,
          studentEmail: draft.studentEmail,
          studentMobile: draft.studentMobile,
          billingAddress: draft.billingAddress,
          items,
          subtotal,
          discount,
          tax,
          taxableAmount: taxableValue,
          gstRate,
          gstMode,
          gstEnabled,
          sellerGstin,
          sacCode,
          totalAmount,
          couponCode: draft.couponCode,
          gateway: 'cashfree',
          paymentMethod: modeLabel,
          gatewayOrderId: cfOrder.cfOrderId || cfOrder.orderId,
        });

        const CashfreeCtor = (window as unknown as { Cashfree: any }).Cashfree;
        const cashfree = CashfreeCtor({ mode: cfOrder.environment });
        const result = await cashfree.checkout({
          paymentSessionId: cfOrder.paymentSessionId,
          redirectTarget: '_modal',
        });

        if (result?.error) {
          setProcessing(false);
          setError(result.error.message || 'Cashfree payment was cancelled or failed.');
          return;
        }

        const verifyRes = await verifyServerCashfreeOrder(orderId);
        if (!verifyRes.verified) {
          setProcessing(false);
          setError(
            `Payment status: ${verifyRes.orderStatus}. Please complete payment or contact support.`
          );
          return;
        }

        const orderObj: Order = {
          orderId,
          studentId: firebaseUser.uid,
          studentName: draft.studentName,
          studentEmail: draft.studentEmail,
          studentMobile: draft.studentMobile,
          billingAddress: draft.billingAddress,
          items,
          subtotal,
          discount,
          tax,
          taxableAmount: taxableValue,
          gstRate,
          gstMode,
          gstEnabled,
          sellerGstin,
          sacCode,
          totalAmount,
          couponCode: draft.couponCode,
          paymentStatus: 'paid',
          orderStatus: 'completed',
          createdAt: null,
          updatedAt: null,
        };
        await finalizeConfirmation({
          order: orderObj,
          verifiedPaymentRef: verifyRes.cfOrderId || orderId,
          usedGatewayLabel: selectedGateway.displayName,
          usedModeLabel: modeLabel,
        });
        return;
      }

      // 3. Enkash / PayU / Easebuzz / PhonePe / Instamojo / Paytm / Stripe / Direct UPI / Bank Transfer / Custom
      let gatewayOrderRef = '';
      if (selectedGateway.provider === 'enkash' && isGatewayServerReady) {
        const enkashRes = await createServerEnkashOrder({
          amountInr: totalAmount,
          orderId,
        });
        gatewayOrderRef = enkashRes.gatewayOrderId;
      }

      await createPendingOrderAndPayment({
        orderId,
        studentId: firebaseUser.uid,
        studentName: draft.studentName,
        studentEmail: draft.studentEmail,
        studentMobile: draft.studentMobile,
        billingAddress: draft.billingAddress,
        items,
        subtotal,
        discount,
        tax,
        taxableAmount: taxableValue,
        gstRate,
        gstMode,
        gstEnabled,
        sellerGstin,
        sacCode,
        totalAmount,
        couponCode: draft.couponCode,
        gateway: selectedGateway.provider,
        paymentMethod: modeLabel,
        gatewayOrderId: gatewayOrderRef,
        gatewayTransactionId: transactionRef.trim(),
      });

      const pendingOrder: Order = {
        orderId,
        studentId: firebaseUser.uid,
        studentName: draft.studentName,
        studentEmail: draft.studentEmail,
        studentMobile: draft.studentMobile,
        billingAddress: draft.billingAddress,
        items,
        subtotal,
        discount,
        tax,
        taxableAmount: taxableValue,
        gstRate,
        gstMode,
        gstEnabled,
        sellerGstin,
        sacCode,
        totalAmount,
        couponCode: draft.couponCode,
        paymentStatus: 'pending',
        orderStatus: 'pending',
        createdAt: null,
        updatedAt: null,
      };

      await finalizeConfirmation({
        order: pendingOrder,
        verifiedPaymentRef: transactionRef.trim(),
        usedGatewayLabel: selectedGateway.displayName,
        usedModeLabel: modeLabel,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process payment.');
      setProcessing(false);
    }
  };

  const safePaymentLink = sanitizeExternalUrl(selectedGateway?.paymentLinkUrl);
  const upiPayUri = selectedGateway?.upiId
    ? `upi://pay?pa=${encodeURIComponent(selectedGateway.upiId)}&pn=${encodeURIComponent(
        settings.siteName
      )}&am=${totalAmount}&cu=INR`
    : '';

  return (
    <PublicLayout>
      <SeoHead
        title={`Enter Payment Details | ${settings.siteName}`}
        description={`Select payment mode and enter details for ${selectedGateway?.displayName || 'checkout'}.`}
        canonicalPath="/checkout/payment"
        noIndex
      />

      {/* Header + Progress */}
      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <Link
                to="/checkout"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change Billing Info or Payment Gateway
              </Link>
              <h1 className="text-2xl sm:text-3xl font-bold font-display">
                Complete Payment via {selectedGateway?.displayName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Choose your payment mode below and enter the required details to finalize enrollment.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-300 bg-white/5 border border-white/15 px-3.5 py-2 rounded-xl shrink-0">
              <Lock className="w-4 h-4" />
              <span>PCI-Safe Verification</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-4 pt-2 border-t border-white/10 text-xs">
            {[
              { step: '✓', label: 'Billing & Select Gateway', done: true, active: false },
              { step: '2', label: 'Enter Payment Mode Details', done: false, active: true },
              { step: '3', label: 'Order Confirmation & Invoice', done: false, active: false },
            ].map((s, i) => (
              <div key={s.label} className="flex items-center gap-2">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                    s.done
                      ? 'bg-emerald-500 text-white'
                      : s.active
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {s.step}
                </span>
                <span className={s.active || s.done ? 'font-semibold text-white' : 'text-slate-400'}>
                  {s.label}
                </span>
                {i < 2 && <span className="text-slate-600 hidden sm:inline">→</span>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Payment Mode Selection & Mode Details Form */}
          <form onSubmit={handleCompletePayment} className="lg:col-span-7 space-y-6">
            {error && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Selected Gateway Banner */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {selectedGateway?.logoUrl ? (
                  <img
                    src={selectedGateway.logoUrl}
                    alt={selectedGateway.displayName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-contain border border-slate-200 dark:border-slate-700 bg-white p-1"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[#0B1F3A]/5 dark:bg-slate-800 text-[#1D4ED8] flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Selected Payment Partner</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedGateway?.displayName}
                  </p>
                </div>
              </div>
              <Link
                to="/checkout"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                Switch Gateway
              </Link>
            </div>

            {/* Step 2A: Choose Payment Mode */}
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                1. Choose Payment Mode
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {availableModes.map((mode) => {
                  const active = selectedMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setSelectedMode(mode.id);
                        setError('');
                      }}
                      className={`p-3.5 rounded-xl border-2 text-left transition-colors flex items-start gap-3 ${
                        active
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04] dark:bg-blue-950/20'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          active
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <ModeIcon id={mode.id} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {mode.label}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                          {mode.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2B: Mode-Specific Detail Entry */}
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                  2. Enter {activeModeMeta.label} Details
                </h2>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {liveModalCheckoutSupported ? 'Server API Active' : 'Reference Verified'}
                </span>
              </div>

              {selectedGateway?.instructions && (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  {selectedGateway.instructions}
                </p>
              )}

              {/* UPI Mode Fields */}
              {selectedMode === 'upi' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold mb-1.5">Preferred UPI App</label>
                    <div className="flex flex-wrap gap-2">
                      {UPI_APPS.map((app) => (
                        <button
                          key={app}
                          type="button"
                          onClick={() => setUpiApp(app)}
                          className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                            upiApp === app
                              ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {app}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      Your UPI ID / VPA {liveModalCheckoutSupported ? '(Pre-filled in checkout)' : ''}
                    </label>
                    <input
                      type="text"
                      value={studentUpiId}
                      onChange={(e) => setStudentUpiId(e.target.value)}
                      placeholder="e.g. yourname@okicici or 98XXXXXXXX@ybl"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                    />
                  </div>

                  {selectedGateway?.upiId && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-slate-500">Pay to Official Academy UPI ID</p>
                        <p className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                          {selectedGateway.upiId}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyUpi(selectedGateway.upiId!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy UPI
                            </>
                          )}
                        </button>
                        {upiPayUri && (
                          <a
                            href={upiPayUri}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8]"
                          >
                            Open UPI App
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Card Mode Fields (PCI-DSS Safe: never capture full PAN or CVV) */}
              {selectedMode === 'card' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">Cardholder Name</label>
                      <input
                        type="text"
                        required
                        value={cardHolderName}
                        onChange={(e) => setCardHolderName(e.target.value)}
                        placeholder="Name printed on card"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Card Network</label>
                      <select
                        value={cardNetwork}
                        onChange={(e) => setCardNetwork(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      >
                        {CARD_NETWORKS.map((net) => (
                          <option key={net} value={net}>
                            {net}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {!liveModalCheckoutSupported && (
                    <div>
                      <label className="block font-semibold mb-1">
                        Last 4 Digits of Card (Optional reconciliation hint — never enter full card number or CVV)
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        pattern="[0-9]*"
                        inputMode="numeric"
                        value={cardLast4}
                        onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="e.g. 4242"
                        className="w-40 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
                      />
                    </div>
                  )}

                  {liveModalCheckoutSupported && (
                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300">
                      For PCI-DSS compliance, card number, expiry, and CVV are entered directly inside {selectedGateway?.displayName}&rsquo;s encrypted popup when you click Pay below.
                    </div>
                  )}
                </div>
              )}

              {/* NetBanking Mode Fields */}
              {selectedMode === 'netbanking' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">Select Bank</label>
                      <select
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      >
                        {POPULAR_BANKS.map((bank) => (
                          <option key={bank} value={bank}>
                            {bank}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Account Holder Name</label>
                      <input
                        type="text"
                        required
                        value={bankAccountHolder}
                        onChange={(e) => setBankAccountHolder(e.target.value)}
                        placeholder="Depositor / Account Name"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Wallets Mode Fields */}
              {selectedMode === 'wallet' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">Select Wallet Provider</label>
                      <select
                        value={walletProvider}
                        onChange={(e) => setWalletProvider(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      >
                        {WALLET_PROVIDERS.map((wp) => (
                          <option key={wp} value={wp}>
                            {wp}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Registered Wallet Mobile</label>
                      <input
                        type="tel"
                        required
                        value={walletMobile}
                        onChange={(e) => setWalletMobile(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* EMI / Pay Later Mode Fields */}
              {selectedMode === 'emi' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">EMI / Pay Later Partner</label>
                      <select
                        value={emiProvider}
                        onChange={(e) => setEmiProvider(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      >
                        {EMI_PROVIDERS.map((ep) => (
                          <option key={ep} value={ep}>
                            {ep}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Installment Tenure</label>
                      <select
                        value={emiMonths}
                        onChange={(e) => setEmiMonths(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      >
                        {[3, 6, 9, 12].map((m) => (
                          <option key={m} value={m}>
                            {m} Months ({formatINR(Math.ceil(totalAmount / m))}/mo approx.)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Bank Transfer Mode Fields */}
              {selectedMode === 'bank_transfer' && (
                <div className="space-y-4 text-xs">
                  {selectedGateway?.bankDetails && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <p className="text-[11px] font-semibold text-slate-500 mb-1">
                        Academy Bank Account Details
                      </p>
                      <p className="whitespace-pre-line font-mono text-xs text-slate-900 dark:text-white">
                        {selectedGateway.bankDetails}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Transfer Method</label>
                      <select
                        value={transferChannel}
                        onChange={(e) =>
                          setTransferChannel(e.target.value as 'IMPS' | 'NEFT' | 'RTGS')
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="IMPS">IMPS (Instant)</option>
                        <option value="NEFT">NEFT</option>
                        <option value="RTGS">RTGS</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Sender Account Name</label>
                      <input
                        type="text"
                        required
                        value={bankAccountHolder}
                        onChange={(e) => setBankAccountHolder(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Originating Bank Name</label>
                      <input
                        type="text"
                        value={remitterBank}
                        onChange={(e) => setRemitterBank(e.target.value)}
                        placeholder="e.g. SBI / HDFC"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Hosted Link + Reference Capture (when not using live instant SDK modal) */}
              {!liveModalCheckoutSupported && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                  {safePaymentLink && (
                    <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-slate-700 dark:text-slate-300 font-medium">
                        Step A: Complete payment on {selectedGateway?.displayName}&rsquo;s hosted page, then paste your Transaction ID below.
                      </p>
                      <a
                        href={safePaymentLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] shrink-0"
                      >
                        Open {selectedGateway?.displayName} Page
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block font-semibold text-slate-900 dark:text-white">
                      Transaction / UTR Reference ID ({activeModeMeta.label})
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      placeholder="Enter Payment Transaction ID or 12-digit UTR number"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={processing}
              className="w-full py-3.5 px-6 rounded-xl text-sm font-bold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {processing
                ? 'Processing Secure Payment...'
                : liveModalCheckoutSupported
                ? `Pay ${formatINR(totalAmount)} Now (${activeModeMeta.label})`
                : `Submit ${activeModeMeta.label} Payment (${formatINR(totalAmount)})`}
            </button>
          </form>

          {/* Right Column: Payable & Billing Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                  Payable Summary
                </h2>
                <span className="text-lg font-bold text-[#0B1F3A] dark:text-white tabular-nums">
                  {formatINR(totalAmount)}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                <p className="text-[11px] font-semibold text-slate-500">Billing Details</p>
                <p className="font-bold text-slate-900 dark:text-white">{draft.studentName}</p>
                <p className="text-slate-600 dark:text-slate-400">
                  {draft.studentEmail} · {draft.studentMobile}
                </p>
                <p className="text-slate-500">{draft.billingAddress}</p>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {items.map((item) => (
                  <div key={item.courseId} className="py-2.5 flex justify-between gap-3">
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {item.title}
                    </span>
                    <span className="font-semibold tabular-nums shrink-0">
                      {formatINR(item.discountedPrice)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>
                    {gstEnabled && tax > 0 && gstMode === 'inclusive'
                      ? 'Subtotal (Incl. GST)'
                      : 'Subtotal'}
                  </span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Coupon Discount</span>
                    <span>- {formatINR(discount)}</span>
                  </div>
                )}
                {gstEnabled && gstRate > 0 && tax > 0 && (
                  <>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400">
                      <span>Taxable Value</span>
                      <span>{formatINR(taxableValue)}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400">
                      <span>
                        {gstMode === 'exclusive'
                          ? `Added GST (${gstRate}%)`
                          : `Included GST (${gstRate}%)`}
                      </span>
                      <span>{formatINR(tax)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span>{tax > 0 ? 'Total Payable (Incl. GST)' : 'Total Payable'}</span>
                  <span>{formatINR(totalAmount)}</span>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <span>Instant GST Tax Invoice generated upon payment completion.</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}

export function CheckoutConfirmationPage() {
  const { settings } = useSettings();
  const location = useLocation();

  const receipt: ConfirmedReceiptState | null = useMemo(() => {
    const stateReceipt = location.state as ConfirmedReceiptState | null;
    if (stateReceipt && stateReceipt.order) return stateReceipt;
    try {
      const raw = sessionStorage.getItem(CHECKOUT_CONFIRMATION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ConfirmedReceiptState;
    } catch {
      return null;
    }
  }, [location.state]);

  if (!receipt?.order) {
    return (
      <PublicLayout>
        <SeoHead
          title={`Order Confirmation | ${settings.siteName}`}
          description={`Order receipt for ${settings.siteName}.`}
          canonicalPath="/checkout/confirmation"
          noIndex
        />
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 mx-auto text-slate-400" />
          <h1 className="text-xl font-bold font-display text-slate-900 dark:text-white">
            No recent order receipt found
          </h1>
          <Link
            to="/student/orders"
            className="inline-flex px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
          >
            View Student Order History
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const { order, verifiedPaymentRef, usedGatewayLabel, usedModeLabel } = receipt;

  return (
    <PublicLayout>
      <SeoHead
        title={`Order Confirmation | ${settings.siteName}`}
        description={`Enrollment confirmation and invoice summary for ${settings.siteName}.`}
        canonicalPath="/checkout/confirmation"
        noIndex
      />

      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-3">
          <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
          <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
            {[
              { step: '✓', label: 'Billing & Select Gateway' },
              { step: '✓', label: 'Payment Mode Details' },
              { step: '3', label: 'Order Confirmation & Invoice' },
            ].map((s, i) => (
              <div key={s.label} className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold bg-emerald-500 text-white">
                  {s.step}
                </span>
                <span className="font-semibold text-white">{s.label}</span>
                {i < 2 && <span className="text-slate-500 hidden sm:inline">→</span>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
          <div className="flex items-start gap-3.5 pb-5 border-b border-slate-200 dark:border-slate-800">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-display">
                {order.paymentStatus === 'paid'
                  ? 'Order Confirmed & Enrolled'
                  : 'Payment Submitted — Verification in Progress'}
              </h1>
              <p className="text-xs font-mono text-slate-500">
                Order ID: {order.orderId}
                {usedGatewayLabel ? ` · Gateway: ${usedGatewayLabel}` : ''}
                {verifiedPaymentRef ? ` · Ref: ${verifiedPaymentRef}` : ''}
              </p>
              {usedModeLabel && (
                <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                  Mode: {usedModeLabel}
                </p>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {order.paymentStatus === 'paid'
              ? 'Your enrollment is active. You can access all videos, downloadable study materials, and timed mock exams right away from your Student Dashboard.'
              : 'Your payment details and reference ID have been recorded securely. As soon as an administrator verifies the settlement in Order Management, your course enrollment activates automatically.'}
          </p>

          <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
              <span>Billed To</span>
              <span>{order.tax > 0 ? 'Total Paid (Incl. GST)' : 'Total Paid'}</span>
            </div>
            <div className="flex items-start justify-between gap-4 text-slate-600 dark:text-slate-400">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{order.studentName}</p>
                <p>
                  {order.studentEmail} · {order.studentMobile}
                </p>
                <p className="mt-0.5">{order.billingAddress}</p>
              </div>
              <p className="text-lg font-bold text-[#0B1F3A] dark:text-white tabular-nums shrink-0">
                {formatINR(order.totalAmount)}
              </p>
            </div>
            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              {order.items.map((item) => (
                <div key={item.courseId} className="flex justify-between gap-3">
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {item.title}
                  </span>
                  <span className="tabular-nums font-semibold">
                    {formatINR(item.discountedPrice)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => generateInvoicePdf(order, settings.siteName, settings)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileDown className="w-4 h-4" />
              Download GST PDF Invoice
            </button>
            <Link
              to="/student/my-courses"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
            >
              Go to My Courses
            </Link>
            <Link
              to="/student/orders"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              View Order History
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
