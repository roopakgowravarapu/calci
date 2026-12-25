import React, { useState } from 'react';
import {
  Moon,
  Sun,
  RotateCcw,
  Trash2,
  Calendar,
  Smartphone,
  Share2,
  FileCheck2,
  RefreshCw,
  Mail,
  Download,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AppSettings } from '../types';
import { UpdateCheckResult, formatBytes } from '../utils/appUpdater';
import { formatReleaseDate } from '../utils/releaseMetadata';

interface SettingsSectionProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onRestoreDefaultDenominations: () => void;
  onClearAllData: () => void;
  onOpenShareApp: () => void;
  currentVersion: string;
  updateResult: UpdateCheckResult | null;
  isCheckingUpdate: boolean;
  isDownloadingUpdate: boolean;
  downloadProgress: number;
  updateError: string | null;
  onCheckForUpdates: () => void;
  onUpdateNow: () => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  settings,
  onUpdateSettings,
  onRestoreDefaultDenominations,
  onClearAllData,
  onOpenShareApp,
  currentVersion,
  updateResult,
  isCheckingUpdate,
  isDownloadingUpdate,
  downloadProgress,
  updateError,
  onCheckForUpdates,
  onUpdateNow,
}) => {
  const [showDeveloperEmail, setShowDeveloperEmail] = useState(false);

  const hasUpdate = Boolean(updateResult?.updateAvailable);
  const latestVersion = updateResult?.latestVersion || currentVersion;
  const displayRelease = hasUpdate
    ? updateResult?.latestRelease
    : updateResult?.installedRelease || updateResult?.latestRelease;
  const displayChangelog =
    hasUpdate
      ? updateResult?.changelog || []
      : displayRelease?.changelog || updateResult?.changelog || [];
  const displayDate = displayRelease?.releaseDate
    ? formatReleaseDate(displayRelease.releaseDate)
    : updateResult?.releaseDate || '';
  return (
    <div className="max-w-md mx-auto w-full px-3 sm:px-4 pt-3 pb-24 space-y-3.5 min-h-[calc(100vh-3.5rem-3.5rem)]">
      {/* Share SumNote App Card */}
      <div className="bg-gradient-to-r from-navy to-navy-light rounded-lg p-3.5 sm:p-4 text-white shadow-md border border-navy-light">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-teal flex items-center justify-center text-white font-bold text-sm shadow-xs">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold leading-tight">Share SumNote App</h3>
              <p className="text-[10px] text-teal-light">Send actual APK to Friends</p>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-gray-300 leading-relaxed mb-3">
          Share the installed APK file directly via WhatsApp, Telegram, Quick Share, Bluetooth, or Gmail.
        </p>

        <button
          onClick={onOpenShareApp}
          className="w-full flex items-center justify-center gap-2 py-2 px-3.5 rounded bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all shadow-xs"
        >
          <Smartphone className="w-4 h-4" />
          <span>Share SumNote APK</span>
        </button>
      </div>

      {/* Appearance Section */}
      <div className="bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light overflow-hidden shadow-2xs">
        <div className="px-4 py-2.5 border-b border-lightGray dark:border-navy-light">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Appearance & Theme
          </h3>
        </div>
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-lightGray-bg dark:bg-navy-card flex items-center justify-center text-teal">
              {settings.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </div>
            <div>
              <p className="text-xs font-bold text-navy dark:text-white">Dark Mode</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Optimized for low-light environments
              </p>
            </div>
          </div>

          <button
            onClick={() => onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
              settings.theme === 'dark' ? 'bg-teal' : 'bg-gray-300'
            }`}
            aria-label="Toggle Dark Mode"
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                settings.theme === 'dark' ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Currency & Display Preferences (Rupees Only) */}
      <div className="bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light overflow-hidden shadow-2xs">
        <div className="px-4 py-2.5 border-b border-lightGray dark:border-navy-light">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Currency & Display
          </h3>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Currency Display (Fixed strictly to INR ₹) */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-navy dark:text-white">Currency</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Indian Rupees (₹) with Lakhs & Crores grouping
              </p>
            </div>
            <span className="font-mono font-bold text-sm bg-mint dark:bg-navy-card text-teal px-2.5 py-1 rounded border border-teal/20">
              ₹ INR
            </span>
          </div>

          {/* Amount in words toggle */}
          <div className="flex items-center justify-between pt-2.5 border-t border-lightGray dark:border-navy-light">
            <div>
              <p className="text-xs font-bold text-navy dark:text-white">Amount in Words</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Display Indian number words (e.g. Six Thousand Rupees Only)
              </p>
            </div>
            <button
              onClick={() => onUpdateSettings({ showNumberWords: !settings.showNumberWords })}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                settings.showNumberWords ? 'bg-teal' : 'bg-gray-300'
              }`}
              aria-label="Toggle Amount in Words"
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  settings.showNumberWords ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Sharing Preferences (Independent Date/Time & Note controls) */}
      <div className="bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light overflow-hidden shadow-2xs">
        <div className="px-4 py-2.5 border-b border-lightGray dark:border-navy-light">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Sharing Preferences
          </h3>
        </div>

        <div className="p-4 space-y-3">
          {/* Include Date & Time */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-navy dark:text-white flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal" /> Include Date & Time by Default
              </p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Include timestamp (e.g. 08 Nov 2026 at 12:03 pm) in summary
              </p>
            </div>
            <button
              onClick={() =>
                onUpdateSettings({
                  includeDateTimeInShare: !settings.includeDateTimeInShare,
                })
              }
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                settings.includeDateTimeInShare ? 'bg-teal' : 'bg-gray-300'
              }`}
              aria-label="Toggle Date and Time in Summary"
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  settings.includeDateTimeInShare ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Include Note */}
          <div className="flex items-center justify-between pt-2.5 border-t border-lightGray dark:border-navy-light">
            <div>
              <p className="text-xs font-bold text-navy dark:text-white flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-teal" /> Include Saved Note by Default
              </p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Include remark/note text in the shared calculation
              </p>
            </div>
            <button
              onClick={() =>
                onUpdateSettings({
                  includeNoteInShare: !settings.includeNoteInShare,
                })
              }
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                settings.includeNoteInShare ? 'bg-teal' : 'bg-gray-300'
              }`}
              aria-label="Toggle Note in Summary"
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  settings.includeNoteInShare ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light overflow-hidden shadow-2xs">
        <div className="px-4 py-2.5 border-b border-lightGray dark:border-navy-light">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Data & Presets
          </h3>
        </div>

        <div className="p-4 space-y-2.5">
          <button
            onClick={() => {
              if (window.confirm('Restore standard Indian cash denominations (₹2000 to ₹1)?')) {
                onRestoreDefaultDenominations();
              }
            }}
            className="w-full flex items-center justify-between p-2.5 rounded border border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <RotateCcw className="w-4 h-4 text-teal" />
              <div>
                <p className="text-xs font-bold text-navy dark:text-white">Restore Default Denominations</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400">
                  Resets to standard 2000, 500, 200, 100, 50, 20, 10, 5, 2, 1
                </p>
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              if (window.confirm('Clear all saved calculations, notes, and preferences? This cannot be undone.')) {
                onClearAllData();
              }
            }}
            className="w-full flex items-center justify-between p-2.5 rounded border border-red-200 dark:border-red-900/40 bg-red-50/40 dark:bg-red-950/20 hover:bg-red-50 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <Trash2 className="w-4 h-4 text-actionRed" />
              <div>
                <p className="text-xs font-bold text-actionRed">Clear All Data</p>
                <p className="text-[10px] text-red-500/80">
                  Wipes local quantities and notes completely
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* App Updates Section (Single source of truth for version status & changelog) */}
      <div className="bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light overflow-hidden shadow-2xs">
        <div className="px-4 py-2.5 border-b border-lightGray dark:border-navy-light flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            App Updates
          </h3>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
              hasUpdate
                ? 'bg-teal-subtle dark:bg-teal-subtleDark text-teal'
                : 'bg-mint/60 dark:bg-navy-card text-totalGreen dark:text-emerald-400'
            }`}
          >
            {hasUpdate ? 'Update Ready' : 'Up to Date'}
          </span>
        </div>

        <div className="p-4 space-y-3">
          {/* Version Summary Row */}
          <div className="grid grid-cols-2 gap-2 p-2.5 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light text-xs">
            <div>
              <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                Current version
              </span>
              <span className="font-mono font-bold text-navy dark:text-white">
                v{currentVersion}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                Latest version
              </span>
              <span
                className={`font-mono font-bold ${
                  hasUpdate ? 'text-teal dark:text-teal-light' : 'text-navy dark:text-white'
                }`}
              >
                v{latestVersion}
              </span>
            </div>
          </div>

          {/* Exact Update Status Banner */}
          <div className="flex items-start gap-2 text-xs">
            {hasUpdate ? (
              <Download className="w-4 h-4 text-teal shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-totalGreen shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <p className="font-semibold text-navy dark:text-white">
                {hasUpdate
                  ? `Version ${latestVersion} is available.`
                  : "You're using the latest version of SumNote."}
              </p>
              {(displayDate || (hasUpdate && updateResult?.assetSizeBytes)) && (
                <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                  {displayDate ? `Released ${displayDate}` : ''}
                  {displayDate && hasUpdate && updateResult?.assetSizeBytes ? ' • ' : ''}
                  {hasUpdate && updateResult?.assetSizeBytes
                    ? formatBytes(updateResult.assetSizeBytes)
                    : ''}
                </p>
              )}
            </div>
          </div>

          {/* Error Banner (if offline or check/download failed) */}
          {updateError && (
            <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 flex items-start gap-2 text-[11px] text-red-700 dark:text-red-300">
              <AlertCircle className="w-3.5 h-3.5 text-actionRed shrink-0 mt-0.5" />
              <span>{updateError}</span>
            </div>
          )}

          {/* Download Progress */}
          {isDownloadingUpdate && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-navy dark:text-white">
                <span>Downloading update...</span>
                <span className="font-mono text-teal">{downloadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-lightGray dark:bg-navy-dark rounded overflow-hidden">
                <div
                  className="h-full bg-teal transition-all duration-200"
                  style={{ width: `${Math.max(downloadProgress, 4)}%` }}
                />
              </div>
            </div>
          )}

          {/* Update Controls (no duplicate or contradictory buttons) */}
          <div className="flex items-center gap-2">
            {hasUpdate && !isDownloadingUpdate && (
              <button
                type="button"
                onClick={onUpdateNow}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Update Now</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCheckForUpdates}
              disabled={isCheckingUpdate || isDownloadingUpdate}
              className={`${
                hasUpdate ? 'px-3' : 'w-full'
              } flex items-center justify-center gap-1.5 py-2 px-3 rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-xs font-semibold text-navy dark:text-gray-200 transition-colors disabled:opacity-50`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin text-teal' : 'text-teal'}`} />
              <span>{isCheckingUpdate ? 'Checking...' : 'Check for Updates'}</span>
            </button>
          </div>

          {/* Centralized What's New Section */}
          {displayChangelog.length > 0 && (
            <div className="pt-2.5 border-t border-lightGray dark:border-navy-light space-y-1.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                What&apos;s new in Version {displayRelease?.versionName || latestVersion}
              </h4>
              <ul className="space-y-1 text-[11px] text-darkText dark:text-gray-300 list-disc pl-4">
                {displayChangelog.map((line, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* About SumNote */}
      <div className="bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-navy dark:bg-teal flex items-center justify-center text-white font-bold text-xs">
              ₹
            </div>
            <div>
              <h4 className="text-xs font-bold text-navy dark:text-white">
                SumNote v{currentVersion}
              </h4>
              <p className="text-[10px] text-teal font-medium">Premium Cash Utility (INR Only)</p>
            </div>
          </div>

          <button
            onClick={onOpenShareApp}
            className="flex items-center gap-1 text-[11px] font-bold text-teal hover:underline"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share APK</span>
          </button>
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-lightGray dark:border-navy-light space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-gray-500 dark:text-gray-400">Developer</span>
            <button
              type="button"
              onClick={() => setShowDeveloperEmail((prev) => !prev)}
              className="font-bold text-teal hover:underline focus:outline-none"
            >
              Roopak
            </button>
          </div>

          {showDeveloperEmail && (
            <div className="flex items-center justify-end">
              <a
                href="mailto:roopakgowravarapu@gmail.com"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-navy dark:text-gray-200 hover:text-teal underline"
              >
                <Mail className="w-3 h-3 text-teal" />
                <span>roopakgowravarapu@gmail.com</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
