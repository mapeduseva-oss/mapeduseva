import { useEffect, useId, useMemo } from 'react';
import { sanitizeSafeStyleText } from '../utils/safeUrl';

interface SafeStyleTagProps {
  id?: string;
  css?: string | null;
}

/**
 * Safely attaches sanitized CSS text to document.head using textContent
 * rather than interpolating raw strings into JSX <style> elements.
 */
export function SafeStyleTag({ id, css }: SafeStyleTagProps) {
  const reactId = useId();
  const elementId = id || `safe-style-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const sanitized = useMemo(() => sanitizeSafeStyleText(css || ''), [css]);

  useEffect(() => {
    if (!sanitized) {
      const existing = document.getElementById(elementId);
      if (existing?.dataset.safeStyle === 'true') {
        existing.remove();
      }
      return;
    }

    let styleEl = document.getElementById(elementId) as HTMLStyleElement | null;
    if (!styleEl || styleEl.tagName.toLowerCase() !== 'style') {
      styleEl = document.createElement('style');
      styleEl.id = elementId;
      styleEl.dataset.safeStyle = 'true';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = sanitized;

    return () => {
      const current = document.getElementById(elementId);
      if (current?.dataset.safeStyle === 'true') {
        current.remove();
      }
    };
  }, [elementId, sanitized]);

  return null;
}
