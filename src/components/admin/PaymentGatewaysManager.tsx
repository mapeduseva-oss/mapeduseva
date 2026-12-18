import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CreditCard,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { PAYMENT_GATEWAY_CATALOG } from '../../data/demoSeedData';
import { makeId } from '../../services/firestoreService';
import {
  getPaymentGatewayConfig,
  type ServerGatewayReadiness,
} from '../../services/paymentService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import type { PaymentGatewayConfig, PaymentGatewayProvider } from '../../types/academy';

const ALL_METHOD_OPTIONS = [
  'UPI',
  'Credit/Debit Cards',
  'NetBanking',
  'Wallets',
  'EMI / Pay Later',
  'Bank Transfer',
];

export function PaymentGatewaysManager({
  gateways,
  onChange,
}: {
  gateways: PaymentGatewayConfig[];
  onChange: (next: PaymentGatewayConfig[]) => void;
}) {
  const [selectedPreset, setSelectedPreset] = useState<PaymentGatewayProvider>('razorpay');
  const [serverReadiness, setServerReadiness] = useState<ServerGatewayReadiness | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  useEffect(() => {
    getPaymentGatewayConfig()
      .then((cfg) => {
        if (cfg.gateways) setServerReadiness(cfg.gateways);
      })
      .catch(() => {});
  }, []);

  const handleAddGateway = () => {
    const preset =
      PAYMENT_GATEWAY_CATALOG.find((c) => c.provider === selectedPreset) ||
      PAYMENT_GATEWAY_CATALOG[PAYMENT_GATEWAY_CATALOG.length - 1];

    const newItem: PaymentGatewayConfig = {
      id: makeId('gw'),
      provider: preset.provider,
      displayName: preset.label,
      description: preset.description,
      enabled: true,
      isDefault: gateways.length === 0,
      environment: 'production',
      supportedMethods: [...preset.defaultMethods],
      upiId: '',
      bankDetails: '',
      paymentLinkUrl: '',
      instructions: '',
      logoUrl: '',
    };
    onChange([...gateways, newItem]);
  };

  const updateGateway = (id: string, patch: Partial<PaymentGatewayConfig>) => {
    onChange(gateways.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const setAsDefault = (id: string) => {
    onChange(
      gateways.map((g) => ({
        ...g,
        isDefault: g.id === id,
        enabled: g.id === id ? true : g.enabled,
      }))
    );
  };

  const moveGateway = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= gateways.length) return;
    const copy = [...gateways];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    onChange(copy);
  };

  const removeGateway = (id: string) => {
    const remaining = gateways.filter((g) => g.id !== id);
    if (remaining.length > 0 && !remaining.some((g) => g.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    onChange(remaining);
  };

  const toggleMethod = (gw: PaymentGatewayConfig, method: string) => {
    const exists = (gw.supportedMethods || []).includes(method);
    const nextMethods = exists
      ? (gw.supportedMethods || []).filter((m) => m !== method)
      : [...(gw.supportedMethods || []), method];
    updateGateway(gw.id, { supportedMethods: nextMethods });
  };

  const getServerStatus = (provider: PaymentGatewayProvider) => {
    if (!serverReadiness) return null;
    if (provider in serverReadiness) {
      const entry = serverReadiness[provider as keyof ServerGatewayReadiness];
      return entry?.configured ? 'connected' : 'missing';
    }
    return null;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold font-display text-slate-900 dark:text-white">
            <CreditCard className="w-4 h-4 text-[#1D4ED8]" />
            Payment Gateways &amp; Checkout Options
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Add, customize, reorder, enable, or remove payment gateways (Razorpay, Cashfree, Enkash, PayU, Easebuzz, PhonePe, Direct UPI, Bank Transfer, or Custom). Server API secrets remain protected in environment variables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPreset}
            aria-label="Choose gateway provider preset"
            onChange={(e) => setSelectedPreset(e.target.value as PaymentGatewayProvider)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
          >
            {PAYMENT_GATEWAY_CATALOG.map((item) => (
              <option key={item.provider} value={item.provider}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddGateway}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Gateway
          </button>
        </div>
      </div>

      {uploadErr && (
        <p className="text-xs font-semibold text-red-600 dark:text-red-400">{uploadErr}</p>
      )}

      {gateways.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          No payment gateways configured. Choose a provider above and click &ldquo;Add Gateway&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {gateways.map((gw, idx) => {
            const presetMeta = PAYMENT_GATEWAY_CATALOG.find((c) => c.provider === gw.provider);
            const srvStatus = getServerStatus(gw.provider);
            return (
              <div
                key={gw.id}
                className={`p-4 rounded-xl border space-y-3.5 text-xs ${
                  gw.enabled
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50'
                    : 'border-slate-200/70 dark:border-slate-800/60 bg-slate-100/60 dark:bg-slate-900/40 opacity-80'
                }`}
              >
                {/* Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {gw.logoUrl ? (
                      <img
                        src={gw.logoUrl}
                        alt={gw.displayName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-lg object-contain border border-slate-200 dark:border-slate-700 bg-white p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-[#0B1F3A]/10 dark:bg-slate-800 text-[#0B1F3A] dark:text-blue-400 flex items-center justify-center shrink-0">
                        <CreditCard className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        {gw.displayName || presetMeta?.label || gw.provider}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-mono uppercase">{gw.provider}</span>
                        {srvStatus === 'connected' && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Server API Ready
                          </span>
                        )}
                        {srvStatus === 'missing' && (
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                            <ShieldCheck className="w-3 h-3" />
                            Hosted Link / UTR Verification Mode
                            {presetMeta?.envHint ? ` (or set ${presetMeta.envHint})` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                      <input
                        type="checkbox"
                        checked={gw.enabled}
                        onChange={(e) => updateGateway(gw.id, { enabled: e.target.checked })}
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      onClick={() => setAsDefault(gw.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                        gw.isDefault
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                          : 'border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900'
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      {gw.isDefault ? 'Default' : 'Set Default'}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveGateway(idx, -1)}
                      aria-label="Move gateway up"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === gateways.length - 1}
                      onClick={() => moveGateway(idx, 1)}
                      aria-label="Move gateway down"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeGateway(gw.id)}
                      aria-label={`Remove ${gw.displayName}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Primary Fields */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Provider Type</label>
                    <select
                      value={gw.provider}
                      onChange={(e) =>
                        updateGateway(gw.id, {
                          provider: e.target.value as PaymentGatewayProvider,
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {PAYMENT_GATEWAY_CATALOG.map((opt) => (
                        <option key={opt.provider} value={opt.provider}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Checkout Display Name</label>
                    <input
                      value={gw.displayName}
                      maxLength={120}
                      onChange={(e) => updateGateway(gw.id, { displayName: e.target.value })}
                      placeholder="e.g. Cashfree Payments"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Environment</label>
                    <select
                      value={gw.environment}
                      onChange={(e) =>
                        updateGateway(gw.id, {
                          environment: e.target.value as 'sandbox' | 'production',
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="production">Live / Production</option>
                      <option value="sandbox">Sandbox / Test</option>
                    </select>
                  </div>
                </div>

                {/* Description & Logo */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Short Description (Shown on Checkout)</label>
                    <input
                      value={gw.description || ''}
                      maxLength={350}
                      onChange={(e) => updateGateway(gw.id, { description: e.target.value })}
                      placeholder="Pay instantly with UPI, RuPay/Visa/Mastercard, NetBanking"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Gateway Logo / Badge (optional)</label>
                    <div className="flex gap-2">
                      <input
                        value={gw.logoUrl || ''}
                        onChange={(e) => updateGateway(gw.id, { logoUrl: e.target.value })}
                        placeholder="https://... or upload logo"
                        className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer inline-flex items-center gap-1 font-semibold shrink-0 hover:border-[#1D4ED8]">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingId === gw.id ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadErr(null);
                            setUploadingId(gw.id);
                            try {
                              const { url } = await uploadCmsImageWithFallback(
                                'public/gateways',
                                f,
                                undefined,
                                { maxWidth: 640, maxHeight: 640, maxChars: 120_000 }
                              );
                              updateGateway(gw.id, { logoUrl: url });
                            } catch (err) {
                              setUploadErr(
                                err instanceof Error ? err.message : 'Unable to upload gateway logo.'
                              );
                            } finally {
                              setUploadingId(null);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Recommended: 240 × 120 px (wide) or 200 × 200 px (1:1 square) · Transparent PNG, SVG, or WEBP
                    </p>
                  </div>
                </div>

                {/* Supported Payment Modes */}
                <div>
                  <label className="block font-semibold mb-1.5">Supported Payment Modes</label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_METHOD_OPTIONS.map((method) => {
                      const active = (gw.supportedMethods || []).includes(method);
                      return (
                        <label
                          key={method}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border cursor-pointer text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => toggleMethod(gw, method)}
                          />
                          {method}
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Public Payment Link / UPI / Bank Details / Student Instructions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block font-semibold mb-1">
                      Hosted Payment Link URL (optional, https://)
                    </label>
                    <input
                      value={gw.paymentLinkUrl || ''}
                      maxLength={500}
                      onChange={(e) => updateGateway(gw.id, { paymentLinkUrl: e.target.value })}
                      placeholder="https://payments.cashfree.com/links/..."
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Public UPI ID / VPA (optional)
                    </label>
                    <input
                      value={gw.upiId || ''}
                      maxLength={160}
                      onChange={(e) => updateGateway(gw.id, { upiId: e.target.value })}
                      placeholder="e.g. academy@icici"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Bank Account Details (for NEFT / IMPS / RTGS, optional)
                    </label>
                    <textarea
                      rows={2}
                      value={gw.bankDetails || ''}
                      maxLength={500}
                      onChange={(e) => updateGateway(gw.id, { bankDetails: e.target.value })}
                      placeholder="Account Name, Bank, A/C No, IFSC Code"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Student Checkout Instructions (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={gw.instructions || ''}
                      maxLength={600}
                      onChange={(e) => updateGateway(gw.id, { instructions: e.target.value })}
                      placeholder="Instructions displayed when student selects this gateway"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
