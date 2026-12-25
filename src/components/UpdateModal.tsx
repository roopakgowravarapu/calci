import React from 'react';
import {
  RefreshCw,
  Download,
  AlertCircle,
  X,
} from 'lucide-react';
import { UpdateCheckResult, formatBytes } from '../utils/appUpdater';

interface UpdateModalProps {
  isOpen: boolean;
  result: UpdateCheckResult | null;
  isDownloading: boolean;
  downloadProgress: number;
  errorMessage: string | null;
  onUpdateNow: () => void;
  onLater: () => void;
}

/**
 * Compact startup & notification pop-up displayed when a newer published version is available.
 */
export const UpdateModal: React.FC<UpdateModalProps> = ({
  isOpen,
  result,
  isDownloading,
  downloadProgress,
  errorMessage,
  onUpdateNow,
  onLater,
}) => {
  if (!isOpen || !result || !result.updateAvailable) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="presentation"
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg shadow-xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-modal-title"
      >
        {/* Compact Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center shrink-0">
              <RefreshCw className={`w-4 h-4 ${isDownloading ? 'animate-spin' : ''}`} />
            </div>
            <h2 id="update-modal-title" className="text-sm font-bold text-navy dark:text-white">
              New update available
            </h2>
          </div>

          {!isDownloading && (
            <button
              type="button"
              onClick={onLater}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
              aria-label="Dismiss for now"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          {/* Version & Date Metadata */}
          <div className="grid grid-cols-3 gap-2 p-2.5 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light text-[11px]">
            <div>
              <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                Installed
              </span>
              <span className="font-mono font-bold text-navy dark:text-white">
                v{result.currentVersion}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                Latest
              </span>
              <span className="font-mono font-bold text-teal dark:text-teal-light">
                v{result.latestVersion}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                Released
              </span>
              <span className="font-medium text-navy dark:text-gray-200">
                {result.releaseDate || 'Available'}
              </span>
            </div>
          </div>

          {/* Scrollable Version-Specific What's New */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                What&apos;s new in v{result.latestVersion}
              </h3>
              {result.assetSizeBytes && (
                <span className="text-[10px] font-mono text-gray-500 dark:text-gray-400">
                  {formatBytes(result.assetSizeBytes)}
                </span>
              )}
            </div>

            <div className="max-h-36 overflow-y-auto p-2.5 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light">
              {result.changelog.length > 0 ? (
                <ul className="space-y-1 text-xs text-darkText dark:text-gray-200 list-disc pl-4">
                  {result.changelog.map((item, idx) => (
                    <li key={idx} className="leading-snug">
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug">
                  SumNote v{result.latestVersion} update package is ready to install.
                </p>
              )}
            </div>
          </div>

          {/* Download Progress */}
          {isDownloading && (
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between text-xs font-semibold text-navy dark:text-white">
                <span>Downloading update...</span>
                <span className="font-mono text-teal">{downloadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-lightGray dark:bg-navy-dark rounded overflow-hidden">
                <div
                  className="h-full bg-teal transition-all duration-200"
                  style={{ width: `${Math.max(downloadProgress, 4)}%` }}
                />
              </div>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                The Android installer will open once download completes.
              </p>
            </div>
          )}

          {/* Error Feedback */}
          {errorMessage && !isDownloading && (
            <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-actionRed shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 dark:text-red-300 leading-snug">
                {errorMessage}
              </p>
            </div>
          )}

          {/* Actions: Later & Update Now */}
          {!isDownloading && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onLater}
                className="py-2 px-3 rounded border border-lightGray-border dark:border-navy-light text-xs font-semibold text-darkText dark:text-gray-200 hover:border-teal transition-colors"
              >
                Later
              </button>
              <button
                type="button"
                onClick={onUpdateNow}
                className="py-2 px-3 rounded bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Update Now</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
