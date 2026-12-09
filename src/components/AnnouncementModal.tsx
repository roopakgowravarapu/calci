import React from 'react';
import { X } from 'lucide-react';
import { AnnouncementData, TextStyleConfig } from '../utils/announcement';

interface AnnouncementModalProps {
  announcement: AnnouncementData | null;
  onDismiss: () => void;
}

function toFontFamily(family: TextStyleConfig['fontFamily']): string {
  if (family === 'serif') return 'Georgia, Cambria, "Times New Roman", Times, serif';
  if (family === 'mono') return '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  return '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
}

function buildTextStyle(cfg: TextStyleConfig): React.CSSProperties {
  return {
    fontSize: `${cfg.fontSize}px`,
    fontFamily: toFontFamily(cfg.fontFamily),
    fontWeight: cfg.fontWeight,
    fontStyle: cfg.fontStyle,
    color: cfg.color,
    textAlign: cfg.textAlign,
  };
}

/**
 * Parses inline markdown links like [Click here](https://example.com)
 * so links appear naturally in the middle of sentences.
 */
function renderInlineText(text: string): React.ReactNode {
  const regex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const label = match[1];
    const url = match[2];
    parts.push(
      <a
        key={`${match.index}-${url}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-teal underline font-semibold hover:text-teal-dark"
      >
        {label}
      </a>
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  announcement,
  onDismiss,
}) => {
  if (!announcement) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light shadow-xl overflow-hidden max-h-[88vh] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-heading"
      >
        <div className="h-1 bg-teal w-full shrink-0" />

        <div className="p-5 space-y-3 overflow-y-auto">
          {(announcement.tag || announcement.allowDismiss) && (
            <div className="flex items-start justify-between gap-2">
              <div
                style={buildTextStyle(announcement.styles.tag)}
                className="flex-1 uppercase tracking-wider leading-snug break-words"
              >
                {announcement.tag ? renderInlineText(announcement.tag) : null}
              </div>
              {announcement.allowDismiss && (
                <button
                  onClick={onDismiss}
                  className="p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded shrink-0"
                  aria-label="Close announcement"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {(announcement.heading || announcement.subheading) && (
            <div className="space-y-1.5">
              {announcement.heading && (
                <h2
                  id="announcement-heading"
                  style={buildTextStyle(announcement.styles.heading)}
                  className="leading-snug break-words"
                >
                  {renderInlineText(announcement.heading)}
                </h2>
              )}
              {announcement.subheading && (
                <p
                  style={buildTextStyle(announcement.styles.subheading)}
                  className="leading-snug break-words"
                >
                  {renderInlineText(announcement.subheading)}
                </p>
              )}
            </div>
          )}

          {announcement.body && (
            <div className="pt-2.5 border-t border-lightGray dark:border-navy-light">
              <p
                style={buildTextStyle(announcement.styles.body)}
                className="leading-relaxed whitespace-pre-wrap break-words"
              >
                {renderInlineText(announcement.body)}
              </p>
            </div>
          )}

          {announcement.allowDismiss && (
            <div className="pt-2">
              <button
                onClick={onDismiss}
                className="w-full py-2.5 px-4 rounded bg-teal hover:bg-teal-dark active:scale-[0.99] text-white text-xs font-bold transition-colors"
              >
                OK
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
