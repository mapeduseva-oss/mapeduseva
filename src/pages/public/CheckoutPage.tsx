import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CreditCard,
  Lock,
  ShieldCheck,
  Tag,
  Trash2,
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
import {
  validateCouponByCode,
} from '../../services/firestoreService';
import {
  calculateOrderGst,
  formatINR,
  getPaymentGatewayConfig,
  type RazorpayConfigResponse,
  verifyServerCashfreeOrder,
} from '../../services/paymentService';
import {
  getCheckoutShadowCss,
  isSafeBgImageUrl,
} from '../../utils/checkoutDefaults';
import type { Coupon, Order, PaymentGatewayConfig } from '../../types/academy';

export const CHECKOUT_SESSION_KEY = 'pa_checkout_session_v1';
export const CHECKOUT_CONFIRMATION_KEY = 'pa_checkout_confirmation_v1';

export interface CheckoutSessionDraft {
  studentName: string;
  studentEmail: string;
  studentMobile: string;
  streetAddress: string;
  city: string;
  stateName: string;
  pincode: string;
  includeGstBusiness: boolean;
  gstinNumber: string;
  billingAddress: string;
  selectedGatewayId: string;
  couponCode: string;
  discount: number;
  tax: number;
  totalAmount: number;
}

export interface ConfirmedReceiptState {
  order: Order;
  verifiedPaymentRef?: string;
  usedGatewayLabel?: string;
  usedModeLabel?: string;
}

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi NCR',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Other / International',
];

function loadSavedDraft(): Partial<CheckoutSessionDraft> {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_SESSION_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<CheckoutSessionDraft>;
  } catch {
    return {};
  }
}

export function CheckoutPage() {
  const { firebaseUser, profile, role, isEmailVerified } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { items, removeFromCart, clearCart, couponCode, setCouponCode } = useCart();
  const { settings, effectiveCheckoutConfig: cfg } = useSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const savedDraft = useMemo(() => loadSavedDraft(), []);

  // Billing details
  const [studentName, setStudentName] = useState(
    savedDraft.studentName || profile?.fullName || ''
  );
  const [studentEmail, setStudentEmail] = useState(
    savedDraft.studentEmail || profile?.email || ''
  );
  const [studentMobile, setStudentMobile] = useState(
    savedDraft.studentMobile || profile?.mobile || ''
  );
  const [streetAddress, setStreetAddress] = useState(savedDraft.streetAddress || '');
  const [city, setCity] = useState(savedDraft.city || '');
  const [stateName, setStateName] = useState(savedDraft.stateName || 'Uttar Pradesh');
  const [pincode, setPincode] = useState(savedDraft.pincode || '');
  const [includeGstBusiness, setIncludeGstBusiness] = useState(
    Boolean(savedDraft.includeGstBusiness)
  );
  const [gstinNumber, setGstinNumber] = useState(savedDraft.gstinNumber || '');

  // Coupons
  const [couponInput, setCouponInput] = useState(savedDraft.couponCode || couponCode || '');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState('');

  // Gateways & state
  const [serverConfig, setServerConfig] = useState<RazorpayConfigResponse | null>(null);
  const [selectedGatewayId, setSelectedGatewayId] = useState<string>(
    savedDraft.selectedGatewayId || ''
  );
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'billing'>('cart');

  useEffect(() => {
    if (profile) {
      setStudentName((v) => v || profile.fullName);
      setStudentEmail((v) => v || profile.email);
      setStudentMobile((v) => v || profile.mobile || '');
    }
  }, [profile]);

  useEffect(() => {
    getPaymentGatewayConfig()
      .then(setServerConfig)
      .catch(() => setServerConfig(null));
  }, []);

  // Restore applied coupon if saved
  useEffect(() => {
    const code = (savedDraft.couponCode || couponCode || '').trim();
    if (code && !appliedCoupon && firebaseUser) {
      validateCouponByCode(code)
        .then((c) => {
          if (c) setAppliedCoupon(c);
        })
        .catch(() => {});
    }
  }, [couponCode, savedDraft.couponCode, firebaseUser, appliedCoupon]);

  // Handle Cashfree return_url verification if user returned with ?cf_order_id=...
  useEffect(() => {
    const cfOrderId = searchParams.get('cf_order_id');
    if (!cfOrderId || !firebaseUser) return;
    verifyServerCashfreeOrder(cfOrderId)
      .then((res) => {
        if (res.verified) {
          const prevConfirmRaw = sessionStorage.getItem(CHECKOUT_CONFIRMATION_KEY);
          if (prevConfirmRaw) {
            const parsed = JSON.parse(prevConfirmRaw) as ConfirmedReceiptState;
            parsed.order.paymentStatus = 'paid';
            parsed.order.orderStatus = 'completed';
            parsed.verifiedPaymentRef = res.cfOrderId || cfOrderId;
            sessionStorage.setItem(CHECKOUT_CONFIRMATION_KEY, JSON.stringify(parsed));
          }
          navigate('/checkout/confirmation', { replace: true });
        }
      })
      .catch(() => {});
  }, [searchParams, firebaseUser, navigate]);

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

  useEffect(() => {
    if (enabledGateways.length === 0) return;
    const stillValid = enabledGateways.some((g) => g.id === selectedGatewayId);
    if (!stillValid) {
      const def = enabledGateways.find((g) => g.isDefault) || enabledGateways[0];
      setSelectedGatewayId(def.id);
    }
  }, [enabledGateways, selectedGatewayId]);

  const selectedGateway =
    enabledGateways.find((g) => g.id === selectedGatewayId) || enabledGateways[0];

  const isGatewayServerReady = (gw?: PaymentGatewayConfig): boolean => {
    if (!gw || !serverConfig) return false;
    if (gw.provider === 'razorpay') {
      return Boolean(serverConfig.gateways?.razorpay?.configured ?? serverConfig.razorpayConfigured);
    }
    if (gw.provider === 'cashfree') {
      return Boolean(serverConfig.gateways?.cashfree?.configured);
    }
    if (gw.provider === 'enkash') {
      return Boolean(serverConfig.gateways?.enkash?.configured);
    }
    return false;
  };

  // Price Calculations
  const originalTotal = items.reduce(
    (sum, i) => sum + (Number(i.price ?? i.discountedPrice) || 0),
    0
  );
  const subtotal = items.reduce(
    (sum, i) => sum + (Number(i.discountedPrice ?? i.price) || 0),
    0
  );
  const catalogSavings = Math.max(0, originalTotal - subtotal);

  let discount = 0;
  if (appliedCoupon && subtotal >= appliedCoupon.minPurchaseAmount) {
    const rawDiscount =
      appliedCoupon.discountType === 'percentage'
        ? Math.round((subtotal * appliedCoupon.discountValue) / 100)
        : appliedCoupon.discountValue;
    discount = subtotal > 0 ? Math.min(Math.max(0, subtotal - 1), rawDiscount) : 0;
  }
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

  const formattedBillingAddress = [
    streetAddress.trim(),
    [city.trim(), stateName.trim(), pincode.trim()].filter(Boolean).join(', '),
    includeGstBusiness && gstinNumber.trim() ? `GSTIN: ${gstinNumber.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' | ')
    .slice(0, 490);

  const handleApplyCoupon = async () => {
    setCouponMsg('');
    if (!couponInput.trim()) return;
    try {
      const c = await validateCouponByCode(couponInput);
      if (!c) {
        setAppliedCoupon(null);
        setCouponMsg('Coupon not found or inactive.');
        return;
      }
      if (c.usedCount >= c.usageLimit) {
        setCouponMsg('Coupon usage limit reached.');
        return;
      }
      if (subtotal < c.minPurchaseAmount) {
        setCouponMsg(`Minimum purchase of ${formatINR(c.minPurchaseAmount)} required.`);
        return;
      }
      setAppliedCoupon(c);
      await setCouponCode(c.code);
      setCouponMsg(
        `Coupon ${c.code} applied (${
          c.discountType === 'percentage'
            ? `${c.discountValue}% off`
            : `${formatINR(c.discountValue)} off`
        }).`
      );
    } catch {
      setCouponMsg('Sign in to apply promotional coupons.');
    }
  };

  const handleRemoveCoupon = async () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponMsg('');
    await setCouponCode('');
  };

  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firebaseUser) {
      openAuthModal('login', '/checkout');
      return;
    }
    if (role === 'student' && !isEmailVerified) {
      setError('Please verify your email address before proceeding to payment.');
      return;
    }
    if (items.length === 0) return;

    if (!streetAddress.trim() || !city.trim() || !pincode.trim()) {
      setError('Please enter your complete billing street address, city, and PIN code.');
      return;
    }

    if (subtotal <= 0 || totalAmount <= 0 || items.some((i) => i.discountedPrice <= 0)) {
      setError(
        'Complete payment is required to access any course. Please remove any unpriced item from your cart or contact support.'
      );
      return;
    }

    if (!selectedGateway) {
      setError('Please select a payment gateway before proceeding.');
      return;
    }

    const draft: CheckoutSessionDraft = {
      studentName: studentName.trim(),
      studentEmail: studentEmail.trim(),
      studentMobile: studentMobile.trim(),
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      stateName: stateName.trim(),
      pincode: pincode.trim(),
      includeGstBusiness,
      gstinNumber: gstinNumber.trim(),
      billingAddress: formattedBillingAddress,
      selectedGatewayId: selectedGateway.id,
      couponCode: appliedCoupon?.code || '',
      discount,
      tax,
      totalAmount,
    };

    sessionStorage.setItem(CHECKOUT_SESSION_KEY, JSON.stringify(draft));
    navigate('/checkout/payment', { state: draft });
  };

  const cardShadow = getCheckoutShadowCss(cfg.cardShadow);
  const hasBgImg = isSafeBgImageUrl(cfg.pageBgImageUrl);
  const pageSurfaceStyle: React.CSSProperties = {
    backgroundColor: cfg.pageBgColor,
    ...(hasBgImg
      ? {
          backgroundImage: `url("${cfg.pageBgImageUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }
      : {}),
    paddingTop: `${cfg.pagePaddingY}px`,
    paddingBottom: `${cfg.pagePaddingY}px`,
  };
  const titleAlignClass =
    cfg.titleAlignment === 'left'
      ? 'text-left'
      : cfg.titleAlignment === 'right'
      ? 'text-right'
      : 'text-center';
  const formatCartMoney = (value: number): string =>
    `${cfg.currencySymbol}${Math.round(Number(value) || 0)}`;
  const formatBillingMoney = (value: number): string => {
    const num = Number(value) || 0;
    if (cfg.currencySymbol === '₹') return formatINR(num);
    return `${cfg.currencySymbol}${Math.round(num).toLocaleString('en-IN')}`;
  };
  const isReversed = cfg.layoutStyle === 'reversed';
  const isStacked = cfg.layoutStyle === 'stacked';
  const showBanner = cfg.bannerEnabled && cfg.bannerText.trim().length > 0;

  return (
    <PublicLayout>
      <SeoHead
        title={`${checkoutStep === 'cart' ? cfg.pageTitle : cfg.billingHeaderTitle} | ${settings.siteName}`}
        description={`Complete your course enrollment securely at ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
        canonicalPath="/checkout"
        noIndex
      />

      {items.length === 0 ? (
        <div className="min-h-[65vh]" style={pageSurfaceStyle}>
          <div
            className="mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
            style={{ maxWidth: `${cfg.containerMaxWidthPx}px` }}
          >
            {showBanner && (
              <div
                className="px-4 py-3 text-xs sm:text-sm font-medium text-center"
                style={{
                  backgroundColor: cfg.bannerBgColor,
                  color: cfg.bannerTextColor,
                  borderRadius: `${Math.min(cfg.cardBorderRadiusPx, 16)}px`,
                }}
              >
                {cfg.bannerText}
              </div>
            )}
            <div className={`space-y-2 ${titleAlignClass}`}>
              <h1
                className="font-extrabold font-display tracking-tight leading-tight"
                style={{ fontSize: `${cfg.titleFontSizePx}px`, color: cfg.titleColor }}
              >
                {cfg.pageTitle}
              </h1>
              {cfg.pageSubtitle.trim() && (
                <p className="text-sm sm:text-base" style={{ color: cfg.mutedTextColor }}>
                  {cfg.pageSubtitle}
                </p>
              )}
            </div>
            <div
              className="p-12 text-center border border-dashed space-y-4"
              style={{
                backgroundColor: cfg.cardBgColor,
                borderColor: cfg.cardBorderColor,
                borderRadius: `${cfg.cardBorderRadiusPx}px`,
                boxShadow: cardShadow,
              }}
            >
              <BookOpen className="w-10 h-10 mx-auto" style={{ color: cfg.mutedTextColor }} />
              <p className="text-base font-semibold" style={{ color: cfg.textColor }}>
                {cfg.emptyCartTitle}
              </p>
              <p
                className="text-xs max-w-md mx-auto leading-relaxed"
                style={{ color: cfg.mutedTextColor }}
              >
                {cfg.emptyCartSubtitle}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <Link
                  to="/courses"
                  className="inline-flex px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: cfg.primaryButtonBg,
                    color: cfg.primaryButtonTextColor,
                    borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                  }}
                >
                  {cfg.emptyPrimaryCtaText}
                </Link>
                <Link
                  to="/tutorials"
                  className="inline-flex px-5 py-2.5 text-xs font-semibold border transition-opacity hover:opacity-85"
                  style={{
                    borderColor: cfg.secondaryButtonBorderColor,
                    color: cfg.secondaryButtonTextColor,
                    borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                  }}
                >
                  {cfg.emptySecondaryCtaText}
                </Link>
              </div>
            </div>
            {cfg.customFooterNote.trim() && (
              <p className="text-xs text-center" style={{ color: cfg.mutedTextColor }}>
                {cfg.customFooterNote}
              </p>
            )}
          </div>
        </div>
      ) : checkoutStep === 'cart' ? (
        /* Stage 1: Fully Customizable "Your Shopping Cart" Layout */
        <div className="min-h-[70vh]" style={pageSurfaceStyle}>
          <div
            className="mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
            style={{ maxWidth: `${cfg.containerMaxWidthPx}px` }}
          >
            {showBanner && (
              <div
                className="px-4 py-3 text-xs sm:text-sm font-medium text-center"
                style={{
                  backgroundColor: cfg.bannerBgColor,
                  color: cfg.bannerTextColor,
                  borderRadius: `${Math.min(cfg.cardBorderRadiusPx, 16)}px`,
                }}
              >
                {cfg.bannerText}
              </div>
            )}

            <div className={`space-y-2 ${titleAlignClass}`}>
              <h1
                className="font-extrabold font-display tracking-tight leading-tight"
                style={{ fontSize: `${cfg.titleFontSizePx}px`, color: cfg.titleColor }}
              >
                {cfg.pageTitle}
              </h1>
              {cfg.pageSubtitle.trim() && (
                <p className="text-sm sm:text-base" style={{ color: cfg.mutedTextColor }}>
                  {cfg.pageSubtitle}
                </p>
              )}
            </div>

            <div
              className={`grid grid-cols-1 items-start ${isStacked ? '' : 'lg:grid-cols-12'}`}
              style={{ gap: `${cfg.cardGapPx}px` }}
            >
              {/* Cart Items Card */}
              <div
                className={`border overflow-hidden ${
                  isStacked ? '' : isReversed ? 'lg:col-span-8 lg:order-2' : 'lg:col-span-8'
                }`}
                style={{
                  backgroundColor: cfg.cardBgColor,
                  borderColor: cfg.cardBorderColor,
                  borderRadius: `${cfg.cardBorderRadiusPx}px`,
                  boxShadow: cardShadow,
                }}
              >
                {items.map((item, itemIdx) => {
                  const instructorLabel =
                    item.instructorName?.trim() ||
                    (item.itemType === 'bundle'
                      ? `${(item.includedCourseIds || []).length} Courses Included`
                      : item.itemType === 'tutorial'
                      ? 'Focused Video Tutorial'
                      : item.itemType === 'plan'
                      ? 'Academy Membership Pass'
                      : settings.siteName);
                  const metaParts = [
                    item.duration?.trim() ||
                      (item.itemType === 'tutorial'
                        ? 'Lifetime access'
                        : item.itemType === 'plan'
                        ? 'Subscription'
                        : ''),
                    item.level?.trim() ||
                      (item.itemType === 'bundle'
                        ? 'Bundle'
                        : item.itemType === 'tutorial'
                        ? 'Video Tutorial'
                        : item.itemType === 'plan'
                        ? 'All Access'
                        : ''),
                  ].filter(Boolean);

                  return (
                    <div
                      key={item.courseId}
                      className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6"
                      style={{
                        padding: `${cfg.cardPaddingPx}px`,
                        borderTop: itemIdx > 0 ? `1px solid ${cfg.dividerColor}` : undefined,
                      }}
                    >
                      {/* Thumbnail */}
                      {cfg.showThumbnails &&
                        (item.thumbnail ? (
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="object-cover border shrink-0"
                            style={{
                              width: `${cfg.thumbnailWidthPx}px`,
                              height: `${cfg.thumbnailHeightPx}px`,
                              borderRadius: `${cfg.thumbnailRadiusPx}px`,
                              borderColor: cfg.cardBorderColor,
                              backgroundColor: cfg.dividerColor,
                            }}
                          />
                        ) : (
                          <div
                            className="border flex items-center justify-center shrink-0"
                            style={{
                              width: `${cfg.thumbnailWidthPx}px`,
                              height: `${cfg.thumbnailHeightPx}px`,
                              borderRadius: `${cfg.thumbnailRadiusPx}px`,
                              borderColor: cfg.cardBorderColor,
                              backgroundColor: cfg.dividerColor,
                            }}
                          >
                            <BookOpen className="w-6 h-6" style={{ color: cfg.priceTextColor }} />
                          </div>
                        ))}

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <h2
                          className="text-base sm:text-[17px] font-bold leading-snug"
                          style={{ color: cfg.textColor }}
                        >
                          {item.title}
                        </h2>
                        {cfg.showInstructor && (
                          <p
                            className="text-sm mt-1 truncate"
                            style={{ color: cfg.mutedTextColor }}
                          >
                            Instructor: {instructorLabel}
                          </p>
                        )}
                        {cfg.showMetadata && metaParts.length > 0 && (
                          <p
                            className="text-xs mt-2 flex flex-wrap items-center gap-x-3 gap-y-1"
                            style={{ color: cfg.mutedTextColor }}
                          >
                            {metaParts.map((part, idx) => (
                              <span key={idx}>{part}</span>
                            ))}
                          </p>
                        )}
                      </div>

                      {/* Price Box + Remove */}
                      {(cfg.showPriceBox || cfg.showRemoveButton) && (
                        <div className="flex items-center justify-between sm:justify-end gap-5 sm:gap-6 shrink-0 pt-2 sm:pt-0">
                          {cfg.showPriceBox && (
                            <div className="space-y-1">
                              <div
                                className="min-w-[128px] px-3 py-2 border flex items-center gap-1.5 tabular-nums select-text"
                                style={{
                                  backgroundColor: cfg.priceBoxBgColor,
                                  borderColor: cfg.priceBoxBorderColor,
                                  borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                                  color: cfg.priceTextColor,
                                }}
                                aria-label={`Price ${formatBillingMoney(item.discountedPrice)}`}
                              >
                                <span className="text-sm font-bold">{cfg.currencySymbol}</span>
                                <span className="text-base font-bold">
                                  {Math.round(Number(item.discountedPrice) || 0)}
                                </span>
                              </div>
                              {cfg.showPriceCaption && (
                                <p
                                  className="text-[11px] pl-0.5 tabular-nums"
                                  style={{ color: cfg.mutedTextColor }}
                                >
                                  {item.price > item.discountedPrice ? (
                                    <span className="line-through">
                                      {formatCartMoney(item.price)}
                                    </span>
                                  ) : (
                                    cfg.fixedFeeCaption
                                  )}
                                </p>
                              )}
                            </div>
                          )}

                          {cfg.showRemoveButton && (
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.courseId)}
                              className="inline-flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-75 cursor-pointer"
                              style={{ color: cfg.removeButtonColor }}
                              aria-label={`${cfg.removeButtonText} ${item.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>{cfg.removeButtonText}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Order Summary Card */}
              <aside
                className={`border space-y-5 ${
                  isStacked
                    ? ''
                    : isReversed
                    ? 'lg:col-span-4 lg:order-1 lg:sticky lg:top-24'
                    : 'lg:col-span-4 lg:sticky lg:top-24'
                }`}
                style={{
                  backgroundColor: cfg.summaryBgColor,
                  borderColor: cfg.summaryBorderColor,
                  borderRadius: `${cfg.cardBorderRadiusPx}px`,
                  padding: `${cfg.cardPaddingPx}px`,
                  boxShadow: cardShadow,
                }}
              >
                <h2
                  className="text-2xl font-bold font-display"
                  style={{ color: cfg.textColor }}
                >
                  {cfg.summaryTitle}
                </h2>

                {cfg.showCouponInCart && (
                  <div
                    className="pt-3 space-y-2"
                    style={{ borderTop: `1px solid ${cfg.dividerColor}` }}
                  >
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag
                          className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                          style={{ color: cfg.mutedTextColor }}
                        />
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Promo code (e.g. WELCOME10)"
                          className="w-full pl-8 pr-3 py-2 border text-xs font-mono"
                          style={{
                            borderColor: cfg.priceBoxBorderColor,
                            backgroundColor: cfg.priceBoxBgColor,
                            color: cfg.textColor,
                            borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                          }}
                        />
                      </div>
                      {appliedCoupon ? (
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="px-3 py-2 text-xs font-semibold border cursor-pointer hover:opacity-80"
                          style={{
                            borderColor: cfg.secondaryButtonBorderColor,
                            color: cfg.secondaryButtonTextColor,
                            borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                          }}
                        >
                          Clear
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="px-4 py-2 text-xs font-semibold cursor-pointer hover:opacity-90"
                          style={{
                            backgroundColor: cfg.primaryButtonBg,
                            color: cfg.primaryButtonTextColor,
                            borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                          }}
                        >
                          Apply
                        </button>
                      )}
                    </div>
                    {couponMsg && (
                      <p className="text-xs font-medium" style={{ color: cfg.billingAccentColor }}>
                        {couponMsg}
                      </p>
                    )}
                  </div>
                )}

                <div
                  className="pt-4 space-y-3.5 text-sm sm:text-[15px] tabular-nums"
                  style={{ borderTop: `1px solid ${cfg.dividerColor}` }}
                >
                  <div className="flex items-center justify-between" style={{ color: cfg.mutedTextColor }}>
                    <span>{cfg.subtotalLabel}</span>
                    <span className="font-medium" style={{ color: cfg.textColor }}>
                      {formatCartMoney(subtotal)}
                    </span>
                  </div>
                  {cfg.showDiscountRow && (
                    <div
                      className="flex items-center justify-between"
                      style={{ color: cfg.mutedTextColor }}
                    >
                      <span>{cfg.discountLabel}</span>
                      <span className="font-medium" style={{ color: cfg.textColor }}>
                        {formatCartMoney(discount)}
                      </span>
                    </div>
                  )}
                  {cfg.showGstBreakdown && gstEnabled && gstMode === 'exclusive' && tax > 0 && (
                    <div
                      className="flex items-center justify-between text-xs"
                      style={{ color: cfg.mutedTextColor }}
                    >
                      <span>GST ({gstRate}%):</span>
                      <span>{formatCartMoney(tax)}</span>
                    </div>
                  )}
                </div>

                <div
                  className="pt-4 flex items-center justify-between text-lg sm:text-xl font-bold tabular-nums"
                  style={{
                    borderTop: `1px solid ${cfg.dividerColor}`,
                    color: cfg.textColor,
                  }}
                >
                  <span>{cfg.totalLabel}</span>
                  <span>{formatCartMoney(totalAmount)}</span>
                </div>

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setCheckoutStep('billing');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-3 px-4 text-sm sm:text-[15px] font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                    style={{
                      backgroundColor: cfg.primaryButtonBg,
                      color: cfg.primaryButtonTextColor,
                      borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                    }}
                  >
                    {cfg.proceedButtonText}
                  </button>
                  {cfg.showClearCartButton && (
                    <button
                      type="button"
                      onClick={clearCart}
                      className="w-full py-3 px-4 text-sm sm:text-[15px] font-semibold border transition-opacity hover:opacity-80 cursor-pointer"
                      style={{
                        borderColor: cfg.secondaryButtonBorderColor,
                        color: cfg.secondaryButtonTextColor,
                        borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                      }}
                    >
                      {cfg.clearCartButtonText}
                    </button>
                  )}
                </div>

                {cfg.showTrustBadgesInCart && cfg.trustNotes.length > 0 && (
                  <div
                    className="pt-4 space-y-2 text-[11px]"
                    style={{
                      borderTop: `1px solid ${cfg.dividerColor}`,
                      color: cfg.mutedTextColor,
                    }}
                  >
                    {cfg.trustNotes.map((note, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        {idx % 2 === 0 ? (
                          <ShieldCheck
                            className="w-4 h-4 shrink-0 mt-0.5"
                            style={{ color: cfg.trustBadgeColor }}
                          />
                        ) : (
                          <Award
                            className="w-4 h-4 shrink-0 mt-0.5"
                            style={{ color: cfg.trustBadgeColor }}
                          />
                        )}
                        <span>{note}</span>
                      </div>
                    ))}
                  </div>
                )}
              </aside>
            </div>

            {cfg.customFooterNote.trim() && (
              <p className="text-xs text-center" style={{ color: cfg.mutedTextColor }}>
                {cfg.customFooterNote}
              </p>
            )}
          </div>
        </div>
      ) : (
        /* Stage 2: Billing & Payment Gateway Selection */
        <>
          <section
            className="border-b border-amber-500/30"
            style={{
              backgroundColor: cfg.billingHeaderBgColor,
              color: cfg.billingHeaderTextColor,
            }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutStep('cart');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to {cfg.pageTitle || 'Shopping Cart'}
                  </button>
                  <h1 className="text-2xl sm:text-3xl font-bold font-display">
                    {cfg.billingHeaderTitle}
                  </h1>
                  <p className="text-xs sm:text-sm opacity-80">
                    {cfg.billingHeaderSubtitle}
                  </p>
                </div>
                {cfg.showSecurityBadge && (
                  <div className="flex items-center gap-2 text-xs text-emerald-300 bg-white/5 border border-white/15 px-3.5 py-2 rounded-xl shrink-0">
                    <Lock className="w-4 h-4" />
                    <span>256-Bit Encrypted Checkout</span>
                  </div>
                )}
              </div>

              {cfg.showProgressSteps && (
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 pt-2 border-t border-white/10 text-xs">
                  {[
                    { step: '1', label: 'Billing & Select Gateway', active: true },
                    { step: '2', label: 'Enter Payment Mode Details', active: false },
                    { step: '3', label: 'Order Confirmation & Invoice', active: false },
                  ].map((s, i) => (
                    <div key={s.step} className="flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                          s.active ? 'text-white' : 'bg-white/10 opacity-80'
                        }`}
                        style={s.active ? { backgroundColor: cfg.billingAccentColor } : undefined}
                      >
                        {s.step}
                      </span>
                      <span className={s.active ? 'font-semibold' : 'opacity-70'}>
                        {s.label}
                      </span>
                      {i < 2 && <span className="opacity-40 hidden sm:inline">→</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Billing + Payment Gateway Selection */}
              <form onSubmit={handleProceedToPayment} className="lg:col-span-7 space-y-6">
              {!firebaseUser && (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
                  <span>Please sign in to complete checkout and link enrollment directly to your student account.</span>
                  <button
                    type="button"
                    onClick={() => openAuthModal('login', '/checkout')}
                    className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white font-semibold shrink-0 hover:bg-[#1D4ED8] transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {firebaseUser && role === 'student' && !isEmailVerified && (
                <div className="p-5 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25">
                  <EmailVerificationGate email={firebaseUser.email} />
                </div>
              )}

              {error && (
                <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Step 1A: Student & Billing Info */}
              <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                    1. Student &amp; Billing Information
                  </h2>
                  <span className="text-[11px] text-slate-500">For GST Tax Invoice</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Full Name</label>
                    <input
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="As it should appear on Certificate & Invoice"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Email Address</label>
                    <input
                      type="email"
                      required
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Mobile Number</label>
                    <input
                      type="tel"
                      required
                      value={studentMobile}
                      onChange={(e) => setStudentMobile(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">PIN / Postal Code</label>
                    <input
                      type="text"
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="e.g. 211011"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">Street / Locality Address</label>
                  <input
                    type="text"
                    required
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="House / Flat No., Street, Landmark"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">City</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Prayagraj"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">State / Union Territory</label>
                    <select
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {cfg.showGstinOption && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={includeGstBusiness}
                        onChange={(e) => setIncludeGstBusiness(e.target.checked)}
                      />
                      Claim GST Input Credit (Add Company GSTIN)
                    </label>

                    {includeGstBusiness && (
                      <div className="space-y-1">
                        <label className="text-xs font-semibold">Organization / GSTIN Number</label>
                        <input
                          type="text"
                          maxLength={32}
                          value={gstinNumber}
                          onChange={(e) => setGstinNumber(e.target.value)}
                          placeholder="e.g. 09AAACM0000A1Z5"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Step 1B: Select Payment Gateway */}
              {totalAmount > 0 && (
                <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                        2. Choose Payment Gateway
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Select a payment partner below, then click &ldquo;{cfg.payButtonPrefix}&rdquo; to enter UPI, Card, NetBanking, or Wallet details.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                      <ShieldCheck className="w-4 h-4" />
                      Secure Checkout
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {enabledGateways.map((gw) => {
                      const isSelected = selectedGateway?.id === gw.id;
                      const serverReady = isGatewayServerReady(gw);
                      return (
                        <button
                          key={gw.id}
                          type="button"
                          onClick={() => {
                            setSelectedGatewayId(gw.id);
                            setError('');
                          }}
                          className={`w-full text-left p-4 rounded-xl border-2 transition-colors flex items-start gap-3.5 ${
                            isSelected
                              ? 'bg-slate-50 dark:bg-slate-800/40'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-950/40'
                          }`}
                          style={isSelected ? { borderColor: cfg.billingAccentColor } : undefined}
                        >
                          <div
                            className={`mt-1 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              isSelected ? '' : 'border-slate-400 dark:border-slate-600'
                            }`}
                            style={isSelected ? { borderColor: cfg.billingAccentColor } : undefined}
                          >
                            {isSelected && (
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: cfg.billingAccentColor }}
                              />
                            )}
                          </div>

                          {gw.logoUrl ? (
                            <img
                              src={gw.logoUrl}
                              alt={gw.displayName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-lg object-contain border border-slate-200 dark:border-slate-700 bg-white p-1 shrink-0"
                            />
                          ) : (
                            <div
                              className="w-10 h-10 rounded-lg bg-[#0B1F3A]/5 dark:bg-slate-800 flex items-center justify-center shrink-0"
                              style={{ color: cfg.billingAccentColor }}
                            >
                              <Wallet className="w-5 h-5" />
                            </div>
                          )}

                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">
                                {gw.displayName}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">
                                {serverReady
                                  ? 'Instant API Checkout'
                                  : gw.environment === 'sandbox'
                                  ? 'Test Mode'
                                  : 'Multi-Mode Checkout'}
                              </span>
                            </div>
                            {gw.description && (
                              <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                                {gw.description}
                              </p>
                            )}
                            {gw.supportedMethods && gw.supportedMethods.length > 0 && (
                              <p
                                className="text-[11px] font-medium"
                                style={{ color: cfg.billingAccentColor }}
                              >
                                {gw.supportedMethods.join(' • ')}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  processing ||
                  totalAmount <= 0 ||
                  Boolean(firebaseUser && role === 'student' && !isEmailVerified)
                }
                className="w-full py-3.5 px-6 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: cfg.billingAccentColor,
                  borderRadius: `${cfg.buttonBorderRadiusPx}px`,
                }}
              >
                <CreditCard className="w-4 h-4" />
                {processing
                  ? 'Preparing Payment...'
                  : `${cfg.payButtonPrefix} (${formatBillingMoney(totalAmount)})`}
                {!processing && totalAmount > 0 && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            {/* Right Column: Sticky Order Summary */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
              <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                    {cfg.summaryTitle}
                  </h2>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    {items.length} {items.length === 1 ? 'Item' : 'Items'}
                  </span>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {items.map((item) => (
                    <div key={item.courseId} className="py-3.5 flex items-start gap-3">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-12 rounded-lg bg-[#0B1F3A]/5 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          <BookOpen className="w-5 h-5" style={{ color: cfg.billingAccentColor }} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                          {item.title}
                        </p>
                        {item.itemType === 'bundle' && (
                          <p
                            className="text-[11px] mt-0.5"
                            style={{ color: cfg.billingAccentColor }}
                          >
                            Course Bundle ({(item.includedCourseIds || []).length} courses)
                          </p>
                        )}
                        {item.itemType === 'tutorial' && (
                          <p
                            className="text-[11px] mt-0.5"
                            style={{ color: cfg.billingAccentColor }}
                          >
                            Video Tutorial · Lifetime access
                          </p>
                        )}
                        {item.itemType === 'plan' && (
                          <p
                            className="text-[11px] mt-0.5"
                            style={{ color: cfg.billingAccentColor }}
                          >
                            Academy Membership Plan
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1 tabular-nums">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {formatBillingMoney(item.discountedPrice)}
                          </span>
                          {item.price > item.discountedPrice && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {formatBillingMoney(item.price)}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.courseId)}
                        className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Coupon Section */}
                <div className="pt-2 space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Promo code (e.g. WELCOME10)"
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                      />
                    </div>
                    {appliedCoupon ? (
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800"
                      >
                        Clear
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:opacity-90"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                  {couponMsg && (
                    <p className="text-xs font-medium" style={{ color: cfg.billingAccentColor }}>
                      {couponMsg}
                    </p>
                  )}
                </div>

                {/* Price Totals */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm tabular-nums">
                  {cfg.showListSavings && catalogSavings > 0 && (
                    <div className="flex justify-between text-slate-500 text-xs">
                      <span>List Price Savings</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        - {formatBillingMoney(catalogSavings)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>
                      {gstEnabled && tax > 0 && gstMode === 'inclusive'
                        ? 'Subtotal (Incl. GST)'
                        : 'Subtotal'}
                    </span>
                    <span>{formatBillingMoney(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Coupon Discount</span>
                    <span>- {formatBillingMoney(discount)}</span>
                  </div>
                  {cfg.showGstBreakdown && gstEnabled && gstRate > 0 && tax > 0 && (
                    <>
                      <div className="flex justify-between text-slate-500 dark:text-slate-400 text-xs">
                        <span>Taxable Value</span>
                        <span>{formatBillingMoney(taxableValue)}</span>
                      </div>
                      <div className="flex justify-between text-slate-500 dark:text-slate-400 text-xs">
                        <span>
                          {gstMode === 'exclusive'
                            ? `Added GST (${gstRate}%)`
                            : `Included GST (${gstRate}%)`}
                        </span>
                        <span>{formatBillingMoney(tax)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-3 border-t border-slate-200 dark:border-slate-800">
                    <span>{tax > 0 ? 'Total Payable (Incl. GST)' : 'Total Payable'}</span>
                    <span>{formatBillingMoney(totalAmount)}</span>
                  </div>
                </div>

                {/* Trust Guarantees */}
                {cfg.trustNotes.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {cfg.trustNotes.map((note, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        {idx % 2 === 0 ? (
                          <ShieldCheck
                            className="w-4 h-4 shrink-0"
                            style={{ color: cfg.trustBadgeColor }}
                          />
                        ) : (
                          <Award
                            className="w-4 h-4 shrink-0"
                            style={{ color: cfg.trustBadgeColor }}
                          />
                        )}
                        <span>{note}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
        </>
      )}
    </PublicLayout>
  );
}
