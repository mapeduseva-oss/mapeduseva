import React from 'react';
import {
  ExternalLink,
  Facebook,
  Github,
  Globe,
  Instagram,
  Linkedin,
  MessageCircle,
  Send,
  Share2,
  Youtube,
} from 'lucide-react';
import { sanitizeSafeExternalHttpUrl, stripControlChars } from '../utils/safeUrl';
import type { SocialPlatformItem, SocialPlatformType } from '../types/academy';

export function sanitizeSocialUrl(raw: string): string | null {
  const trimmed = stripControlChars(raw || '').trim();
  if (!trimmed) return null;
  const compactLower = trimmed.replace(/\s+/g, '').toLowerCase();
  if (
    compactLower.startsWith('javascript:') ||
    compactLower.startsWith('data:') ||
    compactLower.startsWith('vbscript:')
  ) {
    return null;
  }
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const safe = sanitizeSafeExternalHttpUrl(withProto);
  return safe || null;
}

export function SocialPlatformIcon({
  platform,
  className = 'w-4 h-4',
}: {
  platform: SocialPlatformType;
  className?: string;
}) {
  switch (platform) {
    case 'youtube':
      return <Youtube className={className} aria-hidden="true" />;
    case 'linkedin':
      return <Linkedin className={className} aria-hidden="true" />;
    case 'instagram':
      return <Instagram className={className} aria-hidden="true" />;
    case 'facebook':
      return <Facebook className={className} aria-hidden="true" />;
    case 'github':
      return <Github className={className} aria-hidden="true" />;
    case 'telegram':
      return <Send className={className} aria-hidden="true" />;
    case 'whatsapp':
      return <MessageCircle className={className} aria-hidden="true" />;
    case 'website':
      return <Globe className={className} aria-hidden="true" />;
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'threads':
      return <Share2 className={className} aria-hidden="true" />;
    default:
      return <ExternalLink className={className} aria-hidden="true" />;
  }
}

export function getActiveSocialPlatforms(
  platforms?: SocialPlatformItem[]
): Array<SocialPlatformItem & { safeUrl: string }> {
  if (!Array.isArray(platforms)) return [];
  const result: Array<SocialPlatformItem & { safeUrl: string }> = [];
  for (const item of platforms) {
    if (!item || item.enabled === false) continue;
    const safeUrl = sanitizeSocialUrl(item.url);
    if (!safeUrl) continue;
    result.push({ ...item, safeUrl });
  }
  return result;
}

export function SocialLinksRow({
  platforms,
  tone = 'dark',
  variant = 'icon',
  className = '',
}: {
  platforms?: SocialPlatformItem[];
  tone?: 'dark' | 'light';
  variant?: 'icon' | 'labeled';
  className?: string;
}) {
  const active = getActiveSocialPlatforms(platforms);
  if (active.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {active.map((item) => {
        if (variant === 'labeled') {
          return (
            <a
              key={item.id}
              href={item.safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Follow on ${item.label}`}
              className={
                tone === 'dark'
                  ? 'inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/10 text-slate-200 border border-white/15 hover:border-amber-400/60 hover:text-amber-300 transition-colors'
                  : 'inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors'
              }
            >
              <SocialPlatformIcon platform={item.platform} className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </a>
          );
        }

        return (
          <a
            key={item.id}
            href={item.safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            className={
              tone === 'dark'
                ? 'w-9 h-9 rounded-xl bg-white/10 border border-white/15 text-slate-200 hover:text-amber-300 hover:border-amber-400/60 hover:bg-white/15 flex items-center justify-center transition-all duration-200'
                : 'w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-[#1D4ED8] hover:border-[#1D4ED8] flex items-center justify-center transition-all duration-200'
            }
          >
            <SocialPlatformIcon platform={item.platform} className="w-4 h-4" />
          </a>
        );
      })}
    </div>
  );
}
