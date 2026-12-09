import React from 'react';
import { X } from 'lucide-react';
import { AnnouncementData } from '../utils/announcement';

interface AnnouncementModalProps {
  announcement: AnnouncementData | null;
  onDismiss: () => void;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  announcement,
  onDismiss,
}) => {
  if (!announcement) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light shadow-xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-heading"
      >
        <div className="h-1 bg-teal w-full" />

        <div className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal">
              Announcement
            </span>
            <button
              onClick={onDismiss}
              className="p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
              aria-label="Close announcement"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1">
            {announcement.heading && (
              <h2
                id="announcement-heading"
                className="text-base font-bold text-navy dark:text-white leading-snug"
              >
                {announcement.heading}
              </h2>
            )}
            {announcement.subheading && (
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 leading-snug">
                {announcement.subheading}
              </p>
            )}
          </div>

          {announcement.body && (
            <div className="pt-2 border-t border-lightGray dark:border-navy-light">
              <p className="text-xs text-darkText dark:text-gray-200 leading-relaxed whitespace-pre-wrap">
                {announcement.body}
              </p>
            </div>
          )}

          <div className="pt-2">
            <button
              onClick={onDismiss}
              className="w-full py-2.5 px-4 rounded bg-teal hover:bg-teal-dark active:scale-[0.99] text-white text-xs font-bold transition-colors"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
