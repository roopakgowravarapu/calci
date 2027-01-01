import React from 'react';
import {
  Download,
  AlertCircle,
  X,
  RefreshCw,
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
  onExitApp?: () => void;
}

/**
 * Single reusable update pop-up shown automatically on startup when an update is detected
 * and opened manually when the user presses Check Updates in Settings.
 */
export const UpdateModal: React.FC<UpdateModalProps> = ({
  isOpen,
  result,
  isDownloading,
  downloadProgress,
  errorMessage,
  onUpdateNow,
  onLater,
  onExitApp,
}) => {
  if (!isOpen || !result || !result.updateAvailable) return null;

  const sizeText = formatBytes(result.assetSizeBytes);
  const isMandatory = Boolean(result.isMandatory);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overscroll-none"
      role="presentation"
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg shadow-xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-modal-title"
      >
        {/* Header matching clean native utility pop-up */}
        <div className="flex items-start justify-between px-4 py-3.5 border-b border-lightGray dark:border-navy-light">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center shrink-0">
              {isDownloading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="update-modal-title"
                className="text-sm font-bold text-navy dark:text-white leading-tight"
              >
                {result.isCorrectiveUpdate
                  ? 'Corrective Update Available'
                  : isMandatory
                    ? 'Required Update Available'
                    : 'New Update Available'}
              </h2>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                {result.releaseDate ? `Released ${result.releaseDate}` : 'SumNote Update'}
              </p>
            </div>
          </div>

          {!isDownloading && !isMandatory && (
            <button
              type="button"
              onClick={onLater}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Clear Version & Update Size Summary */}
        <div className="px-4 pt-3.5 pb-1">
          <div className="grid grid-cols-3 gap-2 p-2.5 rounded border border-lightGray dark:border-navy-light bg-warmWhite/60 dark:bg-navy-dark/50 text-center">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Installed
              </p>
              <p className="text-xs font-bold font-mono text-navy dark:text-white mt-0.5">
                v{result.currentVersion}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Latest
              </p>
              <p className="text-xs font-bold font-mono text-teal mt-0.5">
                v{result.latestVersion}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Update Size
              </p>
              <p className="text-xs font-bold font-mono text-navy dark:text-white mt-0.5">
                {sizeText || '~1.4 MB'}
              </p>
            </div>
          </div>
        </div>

        {/* Version-specific What's New Changelog */}
        <div className="px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-navy dark:text-white">
              What&apos;s New
            </h3>
          </div>

          <div className="max-h-40 overflow-y-auto pr-1">
            {result.changelog.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-darkText dark:text-gray-200">
                {result.changelog.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-navy dark:text-teal-light font-bold leading-relaxed">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                SumNote v{result.latestVersion} is ready to download and install.
              </p>
            )}
          </div>

          {/* Live Download Progress */}
          {isDownloading && (
            <div className="space-y-1.5 pt-1">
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
                The Android package installer will open automatically once finished.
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
        </div>

        {/* Bottom Buttons: Exit (if mandatory) or Later & Update Now */}
        {!isDownloading && (
          <div className="px-4 py-3 border-t border-lightGray dark:border-navy-light bg-warmWhite/40 dark:bg-navy-dark/40 space-y-2">
            {isMandatory && (
              <p className="text-[11px] text-center font-medium text-amber-700 dark:text-amber-300">
                This update is required to continue using SumNote.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={isMandatory ? (onExitApp || onLater) : onLater}
                className="py-2 px-3 rounded border border-lightGray-border dark:border-navy-light text-xs font-semibold text-navy dark:text-gray-200 hover:border-teal transition-colors"
              >
                {isMandatory ? 'Close App' : 'Later'}
              </button>
              <button
                type="button"
                onClick={onUpdateNow}
                className="py-2 px-3 rounded bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
              >
                <span>Update Now</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
