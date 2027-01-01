import React, { useEffect, useState } from 'react';
import { Edit3, Check, RotateCcw, Share2, Plus } from 'lucide-react';
import { ActiveTab } from '../types';

function formatIstDateTime(nowMs: number): { dateStr: string; timeStr: string } {
  const dateObj = new Date(nowMs);
  try {
    const dateStr = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(dateObj);
    const timeStr = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(dateObj);
    return { dateStr, timeStr };
  } catch {
    return {
      dateStr: dateObj.toLocaleDateString('en-IN'),
      timeStr: dateObj.toLocaleTimeString('en-IN'),
    };
  }
}

interface HeaderProps {
  activeTab: ActiveTab;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  onOpenAddModal: () => void;
  onResetQuantities: () => void;
  onOpenShare: () => void;
  hasQuantities: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  isEditMode,
  onToggleEditMode,
  onOpenAddModal,
  onResetQuantities,
  onOpenShare,
  hasQuantities,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const ist = formatIstDateTime(nowMs);

  const getTabTitle = () => {
    switch (activeTab) {
      case 'cash':
        return 'SumNote';
      case 'calc':
        return 'Calculator';
      case 'notes':
        return 'Cash Notes';
      case 'settings':
        return 'Settings';
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-warmWhite/95 dark:bg-navy-dark/95 backdrop-blur-md border-b border-lightGray dark:border-navy-light pt-[max(0.5rem,env(safe-area-inset-top))] px-4 py-3">
      <div className="max-w-md mx-auto flex items-center justify-between">
        {/* Left: Brand / Title */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-navy dark:bg-teal flex items-center justify-center text-white font-bold text-base shadow-sm">
            ₹
          </div>
          <div>
            <h1 className="text-base font-bold text-navy dark:text-white tracking-tight leading-none">
              {getTabTitle()}
            </h1>
            <p className="text-[10px] uppercase font-medium text-teal dark:text-teal-light tracking-wider mt-0.5">
              {activeTab === 'cash' ? 'Denomination Counter' : 'Financial Utility'}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        {activeTab === 'cash' && (
          <div className="flex items-center gap-1.5">
            {isEditMode ? (
              <>
                <button
                  onClick={onOpenAddModal}
                  className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded bg-teal text-white hover:bg-teal-dark active:scale-95 transition-all"
                  aria-label="Add Denomination"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
                <button
                  onClick={onToggleEditMode}
                  className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded bg-navy dark:bg-navy-card text-white hover:bg-navy-light active:scale-95 transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Done</span>
                </button>
              </>
            ) : (
              <>
                {hasQuantities && (
                  <button
                    onClick={onResetQuantities}
                    title="Reset All Quantities"
                    className="p-1.5 text-gray-500 dark:text-gray-400 hover:text-actionRed dark:hover:text-red-400 rounded transition-colors"
                    aria-label="Clear all quantities"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={onOpenShare}
                  title="Share Cash Summary"
                  className="p-1.5 text-gray-600 dark:text-gray-300 hover:text-teal dark:hover:text-teal-light rounded transition-colors"
                  aria-label="Share Cash Summary"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={onToggleEditMode}
                  className="flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded border border-lightGray-border dark:border-navy-light bg-white dark:bg-navy text-darkText dark:text-gray-200 hover:border-teal transition-all"
                  aria-label="Edit Denominations"
                >
                  <Edit3 className="w-3.5 h-3.5 text-teal" />
                  <span>Edit</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Dedicated IST Date & Time Bar */}
      <div className="max-w-md mx-auto mt-2 pt-1.5 border-t border-lightGray/70 dark:border-navy-light/70 flex items-center justify-between text-[11px] font-medium text-gray-600 dark:text-gray-300">
        <span>{ist.dateStr}</span>
        <span className="font-mono text-navy dark:text-teal-light font-semibold">
          {ist.timeStr} IST
        </span>
      </div>
    </header>
  );
};

