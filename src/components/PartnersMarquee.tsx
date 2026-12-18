import React, { useId, useMemo, useState } from 'react';
import { Building2, ExternalLink } from 'lucide-react';
import type { PartnerItem } from '../types/academy';

function PartnerLogo({ partner }: { partner: PartnerItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (partner.logoUrl && !imgFailed) {
    return (
      <img
        src={partner.logoUrl}
        alt={partner.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-14 h-14 rounded-xl object-contain border border-slate-200 dark:border-slate-700 bg-white p-1.5 shrink-0"
      />
    );
  }

  return (
    <div className="w-14 h-14 rounded-xl bg-[#0B1F3A]/5 dark:bg-slate-800 text-[#0B1F3A] dark:text-amber-300 flex items-center justify-center shrink-0">
      <Building2 className="w-6 h-6" />
    </div>
  );
}

function PartnerCard({
  partner,
  isClone = false,
}: {
  partner: PartnerItem;
  isClone?: boolean;
}) {
  const hasValidWebsite =
    typeof partner.website === 'string' && /^https?:\/\//i.test(partner.website.trim());

  return (
    <div className="w-[270px] sm:w-[300px] shrink-0 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-4 hover:border-[#1D4ED8]/50 hover:shadow-md transition-all duration-200">
      <PartnerLogo partner={partner} />
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white leading-snug truncate">
          {partner.name}
        </h3>
        {partner.role && (
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {partner.role}
          </p>
        )}
        {hasValidWebsite && (
          <a
            href={partner.website!.trim()}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={isClone ? -1 : undefined}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
          >
            Visit Website
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
}

export function PartnersMarquee({ partners }: { partners: PartnerItem[] }) {
  const reactId = useId();
  const trackId = useMemo(
    () => `partners-marquee-track-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [reactId]
  );

  const validPartners = useMemo(
    () => partners.filter((p) => (p.name || '').trim().length > 0 || (p.logoUrl || '').trim().length > 0),
    [partners]
  );

  const { halfTrack, durationSec } = useMemo(() => {
    const count = validPartners.length;
    if (count === 0) {
      return { halfTrack: [] as Array<{ key: string; partner: PartnerItem; originalIndex: number }>, durationSec: 24 };
    }
    const repeatsPerHalf =
      count === 1 ? 6 : count === 2 ? 4 : count === 3 ? 3 : count <= 5 ? 2 : 1;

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

    const duration = Math.max(20, Math.min(72, Math.round(items.length * 4.5)));
    return { halfTrack: items, durationSec: duration };
  }, [validPartners]);

  if (validPartners.length === 0) return null;

  return (
    <div className="relative partners-marquee-viewport py-1">
      <style>{`#${trackId} { animation-duration: ${durationSec}s; }`}</style>
      <div id={trackId} className="partners-marquee-track">
        {/* First half (accessible primary items + decorative repeats if partner count is small) */}
        <div className="flex items-stretch gap-5 pr-5 shrink-0">
          {halfTrack.map((entry, idx) => {
            const isRepeat = idx >= validPartners.length;
            return (
              <div
                key={`a-${entry.key}`}
                aria-hidden={isRepeat ? 'true' : undefined}
                className="flex"
              >
                <PartnerCard partner={entry.partner} isClone={isRepeat} />
              </div>
            );
          })}
        </div>

        {/* Second identical half for seamless -50% infinite loop */}
        <div aria-hidden="true" className="flex items-stretch gap-5 pr-5 shrink-0">
          {halfTrack.map((entry) => (
            <PartnerCard key={`b-${entry.key}`} partner={entry.partner} isClone />
          ))}
        </div>
      </div>
    </div>
  );
}
