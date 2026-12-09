import React, { useEffect, useState } from 'react';
import { Wrench, RefreshCw, Loader2, Clock } from 'lucide-react';
import { MaintenanceStatus } from '../utils/maintenance';

interface MaintenanceScreenProps {
  status: MaintenanceStatus;
  isChecking: boolean;
  onRetry: () => void;
  onTimerExpired: () => void;
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export const MaintenanceScreen: React.FC<MaintenanceScreenProps> = ({
  status,
  isChecking,
  onRetry,
  onTimerExpired,
}) => {
  const [remainingMs, setRemainingMs] = useState<number | null>(() =>
    status.returnAt ? Math.max(0, status.returnAt - Date.now()) : null
  );

  useEffect(() => {
    if (!status.returnAt) {
      setRemainingMs(null);
      return;
    }

    const updateTimer = () => {
      const diff = status.returnAt! - Date.now();
      if (diff <= 0) {
        setRemainingMs(0);
        onTimerExpired();
      } else {
        setRemainingMs(diff);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [status.returnAt, onTimerExpired]);

  const returnTimeText = status.returnAt
    ? new Date(status.returnAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="min-h-screen bg-warmWhite dark:bg-navy-dark text-darkText dark:text-gray-100 flex items-center justify-center p-5">
      <div className="w-full max-w-sm bg-white dark:bg-navy rounded-xl border border-lightGray dark:border-navy-light shadow-xl p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-xl bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center mx-auto">
          <Wrench className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-teal">
            SumNote
          </p>
          <h1 className="text-lg font-extrabold text-navy dark:text-white">
            {status.title}
          </h1>
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            {status.message}
          </p>
        </div>

        {remainingMs !== null && (
          <div className="p-3 rounded-lg bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              <Clock className="w-3.5 h-3.5 text-teal" />
              <span>Returning In</span>
            </div>
            <p className="font-mono text-2xl font-extrabold text-navy dark:text-white tracking-wider">
              {formatCountdown(remainingMs)}
            </p>
            {returnTimeText && (
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Expected back at {returnTimeText}
              </p>
            )}
          </div>
        )}

        <button
          onClick={onRetry}
          disabled={isChecking}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all disabled:opacity-60"
        >
          {isChecking ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Checking...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>Check Again</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
