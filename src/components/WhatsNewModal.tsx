import React from 'react';
import { FileText, X } from 'lucide-react';
import { ReleaseMetadataEntry } from '../types';
import { formatReleaseDate } from '../utils/releaseMetadata';

interface WhatsNewModalProps {
  isOpen: boolean;
  installedVersion: string;
  release: ReleaseMetadataEntry | null;
  onClose: () => void;
}

/**
 * Compact pop-up opened from the Settings footer "What's New" row showing
 * the currently installed version's release date and version-specific changelog.
 */
export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  isOpen,
  installedVersion,
  release,
  onClose,
}) => {
  if (!isOpen) return null;

  const displayVersion = release?.versionName || installedVersion;
  const displayDate = release?.releaseDate ? formatReleaseDate(release.releaseDate) : '';
  const changelog = release?.changelog || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg shadow-xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <h2 id="whats-new-title" className="text-sm font-bold text-navy dark:text-white">
              What&apos;s New
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between px-2.5 py-2 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light text-xs">
            <div>
              <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                Installed Version
              </span>
              <span className="font-mono font-bold text-navy dark:text-white">
                v{displayVersion}
              </span>
            </div>
            {displayDate && (
              <div className="text-right">
                <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                  Release Date
                </span>
                <span className="font-medium text-navy dark:text-gray-200">
                  {displayDate}
                </span>
              </div>
            )}
          </div>

          <div className="max-h-48 overflow-y-auto p-2.5 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light">
            {changelog.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-darkText dark:text-gray-200 list-disc pl-4">
                {changelog.map((item, idx) => (
                  <li key={idx} className="leading-snug">
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug">
                No release notes recorded for v{displayVersion}.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 px-4 rounded bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
