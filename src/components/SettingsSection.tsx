import React, { useEffect, useState } from 'react';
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
  FileText,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { AppSettings } from '../types';
import {
  formatCountdown,
  getCelebrationWindow,
  NY_PROD_END_MS,
} from '../utils/newYearCelebration';

interface SettingsSectionProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onRestoreDefaultDenominations: () => void;
  onClearAllData: () => void;
  onOpenShareApp: () => void;
  currentVersion: string;
  isCheckingUpdate: boolean;
  onCheckForUpdates: () => void;
  onOpenWhatsNew: () => void;
  onScheduleNewYearTest?: (targetMs: number) => void;
  onClearNewYearSchedule?: () => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  settings,
  onUpdateSettings,
  onRestoreDefaultDenominations,
  onClearAllData,
  onOpenShareApp,
  currentVersion,
  isCheckingUpdate,
  onCheckForUpdates,
  onOpenWhatsNew,
  onScheduleNewYearTest,
  onClearNewYearSchedule,
}) => {
  const [showDeveloperEmail, setShowDeveloperEmail] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [scheduleTimeInput, setScheduleTimeInput] = useState<string>(() => {
    const d = new Date(Date.now() + 2 * 60 * 1000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const nyWindow = getCelebrationWindow();
  const showTimerCard = nyWindow.isCustom || nowMs < NY_PROD_END_MS;
  const isNyActive = nowMs >= nyWindow.startMs && nowMs < nyWindow.endMs;
  const remainingMs = isNyActive ? nyWindow.endMs - nowMs : Math.max(0, nyWindow.startMs - nowMs);

  const handleScheduleClick = () => {
    if (!onScheduleNewYearTest) return;
    const [hhStr, mmStr] = scheduleTimeInput.split(':');
    const hh = parseInt(hhStr, 10);
    const mm = parseInt(mmStr, 10);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
    const target = new Date();
    target.setHours(hh, mm, 0, 0);
    if (target.getTime() <= Date.now()) {
      target.setDate(target.getDate() + 1);
    }
    onScheduleNewYearTest(target.getTime());
  };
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

      {/* About SumNote Footer (v1.4.5 layout + What's New row) */}
      <div className="bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light p-3 sm:p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-1.5 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded bg-navy dark:bg-teal flex items-center justify-center text-white font-bold text-xs shrink-0">
              ₹
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-navy dark:text-white leading-tight truncate">
                SumNote v{currentVersion}
              </h4>
              <p className="text-[9.5px] min-[390px]:text-[10px] tracking-tight text-teal font-medium leading-tight">
                Premium Cash Utility (INR Only)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onCheckForUpdates}
              disabled={isCheckingUpdate}
              className="flex flex-col items-center gap-0.5 text-[10px] sm:text-[11px] font-bold text-teal hover:underline disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
              <span>Check Updates</span>
            </button>
            <button
              type="button"
              onClick={onOpenShareApp}
              className="flex flex-col items-center gap-0.5 text-[10px] sm:text-[11px] font-bold text-teal hover:underline"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share APK</span>
            </button>
          </div>
        </div>

        {/* What's New Row */}
        <div className="mt-2.5 border-t border-lightGray dark:border-navy-light">
          <button
            type="button"
            onClick={onOpenWhatsNew}
            className="w-full py-2.5 flex items-center justify-between text-left hover:opacity-80 transition-opacity"
          >
            <span className="flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-teal shrink-0" />
              <span className="text-xs font-bold text-navy dark:text-white">What&apos;s New</span>
            </span>
            <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
          </button>
        </div>

        {/* Developer Row */}
        <div className="pt-2.5 border-t border-lightGray dark:border-navy-light space-y-1.5">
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

      {showTimerCard && (
        <div className="bg-white dark:bg-navy rounded-lg border border-lightGray dark:border-navy-light p-3.5 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded bg-navy/5 dark:bg-white/10 text-teal flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-navy dark:text-white leading-tight">
                  New Year 2027 Timer
                </p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                  {nyWindow.isCustom
                    ? `Scheduled for ${new Date(nyWindow.startMs).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`
                    : 'Activates 01 Jan 2027, 12:00 AM IST'}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block px-2 py-1 rounded bg-navy text-[#F5D061] font-mono text-xs font-bold">
                {isNyActive ? 'ACTIVE' : formatCountdown(remainingMs)}
              </span>
            </div>
          </div>

          {onScheduleNewYearTest && (
            <div className="pt-2 border-t border-lightGray dark:border-navy-light flex items-center justify-between gap-2">
              <input
                type="time"
                value={scheduleTimeInput}
                onChange={(e) => setScheduleTimeInput(e.target.value)}
                aria-label="Schedule New Year test time"
                className="flex-1 min-w-0 px-2 py-1.5 text-xs font-mono rounded border border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-navy dark:text-white"
              />
              <button
                type="button"
                onClick={handleScheduleClick}
                className="px-3 py-1.5 rounded bg-teal text-white text-xs font-semibold shrink-0 hover:opacity-90"
              >
                Schedule
              </button>
              {nyWindow.isCustom && onClearNewYearSchedule && (
                <button
                  type="button"
                  onClick={onClearNewYearSchedule}
                  className="px-2.5 py-1.5 rounded border border-lightGray dark:border-navy-light text-xs font-medium text-gray-600 dark:text-gray-300 shrink-0"
                >
                  Reset
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
