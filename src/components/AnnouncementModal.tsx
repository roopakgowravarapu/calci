import React from 'react';
import { X, ExternalLink } from 'lucide-react';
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

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  announcement,
  onDismiss,
}) => {
  if (!announcement) return null;

  const positionClass =
    announcement.position === 'top'
      ? 'items-start pt-8'
      : announcement.position === 'bottom'
      ? 'items-end pb-8'
      : 'items-center';

  return (
    <div className={`fixed inset-0 z-50 flex justify-center p-4 bg-black/60 ${positionClass}`}>
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light shadow-xl overflow-hidden max-h-[88vh] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-heading"
      >
        <div className="h-1 bg-teal w-full shrink-0" />

        <div className="p-5 space-y-3 overflow-y-auto">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal">
              Announcement
            </span>
            {announcement.allowDismiss && (
              <button
                onClick={onDismiss}
                className="p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
                aria-label="Close announcement"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            {announcement.heading && (
              <h2
                id="announcement-heading"
                style={buildTextStyle(announcement.styles.heading)}
                className="leading-snug break-words"
              >
                {announcement.heading}
              </h2>
            )}
            {announcement.subheading && (
              <p
                style={buildTextStyle(announcement.styles.subheading)}
                className="leading-snug break-words"
              >
                {announcement.subheading}
              </p>
            )}
          </div>

          {announcement.body && (
            <div className="pt-2.5 border-t border-lightGray dark:border-navy-light">
              <p
                style={buildTextStyle(announcement.styles.body)}
                className="leading-relaxed whitespace-pre-wrap break-words"
              >
                {announcement.body}
              </p>
            </div>
          )}

          {announcement.links.length > 0 && (
            <div className="pt-2 space-y-1.5">
              {announcement.links.map((link, idx) => (
                <a
                  key={`${link.url}-${idx}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-xs font-semibold text-teal transition-colors"
                >
                  <span className="truncate">{link.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ))}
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
