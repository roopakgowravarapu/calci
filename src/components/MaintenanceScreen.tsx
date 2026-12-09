import React from 'react';
import { Wrench, RefreshCw, Loader2 } from 'lucide-react';
import { MaintenanceStatus } from '../utils/maintenance';

interface MaintenanceScreenProps {
  status: MaintenanceStatus;
  isChecking: boolean;
  onRetry: () => void;
}

export const MaintenanceScreen: React.FC<MaintenanceScreenProps> = ({
  status,
  isChecking,
  onRetry,
}) => {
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
