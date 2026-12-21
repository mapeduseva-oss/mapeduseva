import React, { useId, useMemo, useState } from 'react';
import { Building2, ExternalLink } from 'lucide-react';
import { SafeStyleTag } from './SafeStyleTag';
import { sanitizeSafeExternalHttpUrl, sanitizeSafeImageSrc } from '../utils/safeUrl';
import type { PartnerItem, PartnersSectionConfig } from '../types/academy';

const DEFAULT_CONFIG: Required<PartnersSectionConfig> = {
  enabled: true,
  eyebrow: 'Trusted Collaborations',
  title: 'Our Partners',
  subtitle: 'Academic institutions, training allies & partner organizations',
  autoScroll: true,
  direction: 'left',
  speedSec: 28,
  pauseOnHover: true,
  repeatToFill: false,
  showLogo: true,
  showRole: true,
  showWebsiteLink: true,
  showOnAboutPage: true,
  cardStyle: 'card',
};

function PartnerLogo({
  partner,
  compact = false,
}: {
  partner: PartnerItem;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = compact ? 'w-10 h-10 rounded-lg p-1' : 'w-14 h-14 rounded-xl p-1.5';

  const safeLogoUrl = sanitizeSafeImageSrc(partner.logoUrl);

  if (safeLogoUrl && !imgFailed) {
    return (
      <img
        src={safeLogoUrl}
        alt={partner.name || 'Partner logo'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} object-contain border border-slate-200 dark:border-slate-700 bg-white shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} bg-[#0B1F3A]/5 dark:bg-slate-800 text-[#0B1F3A] dark:text-amber-300 flex items-center justify-center shrink-0`}
    >
      <Building2 className={compact ? 'w-4 h-4' : 'w-6 h-6'} />
    </div>
  );
}

function PartnerCard({
  partner,
  config,
  isClone = false,
  fullWidth = false,
}: {
  partner: PartnerItem;
  config: Required<PartnersSectionConfig>;
  isClone?: boolean;
  fullWidth?: boolean;
}) {
  const safeWebsiteUrl = config.showWebsiteLink
    ? sanitizeSafeExternalHttpUrl(partner.website)
    : '';
  const hasValidWebsite = Boolean(safeWebsiteUrl);

  const compact = config.cardStyle === 'compact';
  const minimal = config.cardStyle === 'minimal';

  const containerClass = minimal
    ? 'bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-900/60 px-4 py-3 rounded-xl'
    : compact
    ? 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 rounded-xl hover:border-[#1D4ED8]/50 hover:shadow-sm'
    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 rounded-2xl hover:border-[#1D4ED8]/50 hover:shadow-md';

  const widthClass = fullWidth
    ? 'w-full'
    : compact
    ? 'w-[230px] sm:w-[250px] shrink-0'
    : 'w-[270px] sm:w-[300px] shrink-0';

  const displayName = (partner.name || '').trim() || 'Partner Organization';

  return (
    <div
      className={`${widthClass} ${containerClass} flex items-center gap-3.5 transition-all duration-200`}
    >
      {config.showLogo && <PartnerLogo partner={partner} compact={compact} />}
      <div className="min-w-0 flex-1 space-y-0.5">
        <h3
          className={`${
            compact ? 'text-xs' : 'text-sm'
          } font-bold text-[#0B1F3A] dark:text-white leading-snug truncate`}
        >
          {displayName}
        </h3>
        {config.showRole && partner.role && (
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {partner.role}
          </p>
        )}
        {hasValidWebsite && (
          <a
            href={safeWebsiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={isClone ? -1 : undefined}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline pt-0.5"
          >
            Visit Website
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
}

export function resolvePartnersSectionConfig(
  config?: PartnersSectionConfig
): Required<PartnersSectionConfig> {
  return {
    ...DEFAULT_CONFIG,
    ...(config || {}),
    eyebrow:
      typeof config?.eyebrow === 'string' ? config.eyebrow : DEFAULT_CONFIG.eyebrow,
    title:
      typeof config?.title === 'string' && config.title.trim()
        ? config.title.trim()
        : DEFAULT_CONFIG.title,
    subtitle:
      typeof config?.subtitle === 'string' ? config.subtitle : DEFAULT_CONFIG.subtitle,
    speedSec:
      typeof config?.speedSec === 'number' && Number.isFinite(config.speedSec)
        ? Math.max(8, Math.min(90, Math.round(config.speedSec)))
        : DEFAULT_CONFIG.speedSec,
  };
}

export function PartnersMarquee({
  partners,
  config,
}: {
  partners: PartnerItem[];
  config?: PartnersSectionConfig;
}) {
  const reactId = useId();
  const trackId = useMemo(
    () => `partners-marquee-track-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [reactId]
  );
  const resolved = useMemo(() => resolvePartnersSectionConfig(config), [config]);

  const validPartners = useMemo(
    () =>
      partners.filter(
        (p) =>
          p.visible !== false &&
          ((p.name || '').trim().length > 0 || (p.logoUrl || '').trim().length > 0)
      ),
    [partners]
  );

  const shouldLoopSeamless =
    resolved.autoScroll && (resolved.repeatToFill || validPartners.length >= 4);

  const { halfTrack, durationSec } = useMemo(() => {
    const count = validPartners.length;
    if (count === 0) {
      return {
        halfTrack: [] as Array<{ key: string; partner: PartnerItem; originalIndex: number }>,
        durationSec: resolved.speedSec,
      };
    }
    const repeatsPerHalf = shouldLoopSeamless
      ? count === 1
        ? 6
        : count === 2
        ? 4
        : count === 3
        ? 3
        : count <= 5
        ? 2
        : 1
      : 1;

    const items: Array<{ key: string; partner: PartnerItem; originalIndex: number }> = [];
    for (let r = 0; r < repeatsPerHalf; r += 1) {
      validPartners.forEach((partner, idx) => {
        items.push({
          key: `${partner.id || idx}-r${r}`,
          partner,
          originalIndex: idx,
        });
      });
    }

    return { halfTrack: items, durationSec: resolved.speedSec };
  }, [validPartners, resolved.speedSec, shouldLoopSeamless]);

  if (validPartners.length === 0) return null;

  // Static grid mode when Admin disables auto-scroll
  if (!resolved.autoScroll) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 py-1">
        {validPartners.map((partner, idx) => (
          <PartnerCard
            key={partner.id || idx}
            partner={partner}
            config={resolved}
            fullWidth
          />
        ))}
      </div>
    );
  }

  const hoverClass = resolved.pauseOnHover ? 'partners-pause-on-hover' : '';

  // Non-repeating smooth glide mode for 1-3 partners when repeatToFill is OFF
  if (!shouldLoopSeamless) {
    const glideDir =
      resolved.direction === 'right' ? 'partners-glide-right' : 'partners-glide-left';
    return (
      <div className={`relative partners-marquee-viewport py-1 ${hoverClass}`}>
        <SafeStyleTag id={`style-${trackId}`} css={`#${trackId} { animation-duration: ${durationSec}s; }`} />
        <div
          id={trackId}
          key={`${validPartners.length}-${resolved.direction}-${durationSec}`}
          className={`partners-glide-track ${glideDir} items-stretch gap-5`}
        >
          {validPartners.map((partner, idx) => (
            <PartnerCard
              key={partner.id || idx}
              partner={partner}
              config={resolved}
            />
          ))}
        </div>
      </div>
    );
  }

  // Classic seamless infinite marquee loop for 4+ partners or repeatToFill enabled
  const reverseClass =
    resolved.direction === 'right' ? 'partners-marquee-track-reverse' : '';

  return (
    <div className={`relative partners-marquee-viewport py-1 ${hoverClass}`}>
      <SafeStyleTag id={`style-${trackId}`} css={`#${trackId} { animation-duration: ${durationSec}s; }`} />
      <div
        id={trackId}
        key={`${validPartners.length}-${resolved.direction}-${durationSec}-${resolved.repeatToFill}`}
        className={`partners-marquee-track ${reverseClass}`}
      >
        <div className="flex items-stretch gap-5 pr-5 shrink-0">
          {halfTrack.map((entry, idx) => {
            const isRepeat = idx >= validPartners.length;
            return (
              <div
                key={`a-${entry.key}`}
                aria-hidden={isRepeat ? 'true' : undefined}
                className="flex"
              >
                <PartnerCard
                  partner={entry.partner}
                  config={resolved}
                  isClone={isRepeat}
                />
              </div>
            );
          })}
        </div>

        <div aria-hidden="true" className="flex items-stretch gap-5 pr-5 shrink-0">
          {halfTrack.map((entry) => (
            <PartnerCard
              key={`b-${entry.key}`}
              partner={entry.partner}
              config={resolved}
              isClone
            />
          ))}
        </div>
      </div>
    </div>
  );
}
