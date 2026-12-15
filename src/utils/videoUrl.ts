export interface VideoEmbedInfo {
  label: string;
  embedUrl: string | null;
  provider: 'youtube' | 'vimeo' | 'drive' | 'direct' | 'invalid';
}

function parseYouTubeStartSeconds(raw: string | null): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (/^\d+$/.test(cleaned)) {
    const secs = Number(cleaned);
    return secs > 0 ? secs : null;
  }
  const match = cleaned.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  const total = hours * 3600 + mins * 60 + secs;
  return total > 0 ? total : null;
}

function buildYouTubeEmbedUrl(videoId: string, startSec: number | null): string {
  const safeId = videoId.trim();
  const base = `https://www.youtube.com/embed/${encodeURIComponent(safeId)}?rel=0`;
  return startSec ? `${base}&start=${startSec}` : base;
}

function extractYouTubeId(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    const id = segments[0];
    return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const vParam = parsed.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) {
      return vParam;
    }

    if (
      segments.length >= 2 &&
      ['embed', 'shorts', 'live', 'v', 'e'].includes(segments[0])
    ) {
      const id = segments[1];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
  }

  return null;
}

export function normalizeVideoInputUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(?:www\.)?(?:youtube\.com|youtu\.be|m\.youtube\.com|vimeo\.com|drive\.google\.com)\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function getVideoEmbedInfo(rawUrl: string): VideoEmbedInfo {
  const normalized = normalizeVideoInputUrl(rawUrl);
  if (!normalized) {
    return { label: 'No video URL provided', embedUrl: null, provider: 'invalid' };
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { label: 'Unsupported URL scheme', embedUrl: null, provider: 'invalid' };
    }

    const ytId = extractYouTubeId(parsed);
    if (ytId) {
      const startSec =
        parseYouTubeStartSeconds(parsed.searchParams.get('t')) ??
        parseYouTubeStartSeconds(parsed.searchParams.get('start'));
      const isShort = parsed.pathname.includes('/shorts/');
      const isLive = parsed.pathname.includes('/live/');
      return {
        label: isShort
          ? 'YouTube Shorts Embed'
          : isLive
          ? 'YouTube Live Embed'
          : 'YouTube Embed',
        embedUrl: buildYouTubeEmbedUrl(ytId, startSec),
        provider: 'youtube',
      };
    }

    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const segments = parsed.pathname.split('/').filter(Boolean);
      const id = [...segments].reverse().find((seg) => /^\d+$/.test(seg));
      if (id) {
        return {
          label: 'Vimeo Embed',
          embedUrl: `https://player.vimeo.com/video/${id}`,
          provider: 'vimeo',
        };
      }
    }

    if (host === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const id = fileMatch?.[1] || parsed.searchParams.get('id');
      if (id) {
        return {
          label: 'Google Drive Embed',
          embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`,
          provider: 'drive',
        };
      }
    }

    return {
      label: 'Direct Video Stream / MP4',
      embedUrl: null,
      provider: 'direct',
    };
  } catch {
    return { label: 'Invalid URL format', embedUrl: null, provider: 'invalid' };
  }
}
