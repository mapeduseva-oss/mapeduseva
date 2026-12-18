import type { NumberFormattingConfig } from '../types/academy';

export const DEFAULT_NUMBER_FORMATTING: NumberFormattingConfig = {
  enabled: true,
  threshold: 1000,
  decimals: 1,
  trimTrailingZeros: true,
  uppercaseSuffix: true,
  applyToPrices: false,
  applyToCounts: true,
};

let globalNumberFormatConfig: NumberFormattingConfig = { ...DEFAULT_NUMBER_FORMATTING };

export function setGlobalNumberFormatConfig(config?: Partial<NumberFormattingConfig> | null): void {
  globalNumberFormatConfig = {
    ...DEFAULT_NUMBER_FORMATTING,
    ...(config || {}),
  };
}

export function getGlobalNumberFormatConfig(): NumberFormattingConfig {
  return globalNumberFormatConfig;
}

export interface CompactFormatOptions {
  config?: Partial<NumberFormattingConfig>;
  isPrice?: boolean;
  exact?: boolean;
}

const COMPACT_TIERS = [
  { value: 1_000_000_000, upper: 'B', lower: 'b' },
  { value: 1_000_000, upper: 'M', lower: 'm' },
  { value: 1_000, upper: 'K', lower: 'k' },
] as const;

export function formatCompactNumber(value: number, options?: CompactFormatOptions): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';

  const cfg: NumberFormattingConfig = options?.config
    ? { ...globalNumberFormatConfig, ...options.config }
    : globalNumberFormatConfig;

  const isPrice = Boolean(options?.isPrice);
  const shouldCompact =
    !options?.exact &&
    cfg.enabled &&
    (isPrice ? cfg.applyToPrices : cfg.applyToCounts);

  const threshold = Math.max(1000, Number(cfg.threshold) || 1000);
  const abs = Math.abs(num);

  if (!shouldCompact || abs < threshold) {
    return num.toLocaleString('en-IN');
  }

  const decimals = Math.min(2, Math.max(0, Math.round(Number(cfg.decimals ?? 1))));
  const sign = num < 0 ? '-' : '';

  let chosenIndex = COMPACT_TIERS.findIndex((t) => abs >= t.value);
  if (chosenIndex === -1) {
    return num.toLocaleString('en-IN');
  }

  let scaled = abs / COMPACT_TIERS[chosenIndex].value;
  if (chosenIndex > 0 && Number(scaled.toFixed(decimals)) >= 1000) {
    chosenIndex -= 1;
    scaled = abs / COMPACT_TIERS[chosenIndex].value;
  }

  let formatted = scaled.toFixed(decimals);
  if (cfg.trimTrailingZeros && decimals > 0) {
    formatted = formatted.replace(/\.0+$|(\.\d*[1-9])0+$/, '$1');
  }

  const tier = COMPACT_TIERS[chosenIndex];
  const suffix = cfg.uppercaseSuffix ? tier.upper : tier.lower;

  return `${sign}${formatted}${suffix}`;
}

export function formatCompactCurrencyINR(
  amount: number,
  options?: Omit<CompactFormatOptions, 'isPrice'>
): string {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';

  const cfg: NumberFormattingConfig = options?.config
    ? { ...globalNumberFormatConfig, ...options.config }
    : globalNumberFormatConfig;

  const threshold = Math.max(1000, Number(cfg.threshold) || 1000);
  if (!options?.exact && cfg.enabled && cfg.applyToPrices && Math.abs(num) >= threshold) {
    const sign = num < 0 ? '-' : '';
    const compact = formatCompactNumber(Math.abs(num), {
      config: cfg,
      isPrice: true,
    });
    return `${sign}₹${compact}`;
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}
