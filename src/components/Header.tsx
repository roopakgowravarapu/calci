import React, { useEffect, useState } from 'react';
import { Edit3, Check, RotateCcw, Share2, Plus } from 'lucide-react';
import { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  onOpenAddModal: () => void;
  onResetQuantities: () => void;
  onOpenShare: () => void;
  hasQuantities: boolean;
}

function formatCompactIst(nowMs: number): { dateStr: string; timeStr: string } {
  const dateObj = new Date(nowMs);
  try {
    const dateStr = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
    }).format(dateObj);
    const timeStr = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
      .format(dateObj)
      .toUpperCase();
    return { dateStr, timeStr };
  } catch {
    return {
      dateStr: dateObj.toLocaleDateString('en-IN'),
      timeStr: dateObj
        .toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .toUpperCase(),
    };
  }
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

  const ist = formatCompactIst(nowMs);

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
    <header className="sticky top-0 z-30 bg-warmWhite/95 dark:bg-navy-dark/95 backdrop-blur-md border-b border-lightGray dark:border-navy-light pt-[max(0.5rem,env(safe-area-inset-top))] px-3 sm:px-4 py-3">
      <div className="max-w-md mx-auto flex items-center justify-between gap-2">
        {/* Left: Brand / Title + Inline IST Date & Time */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded bg-navy dark:bg-teal flex items-center justify-center text-white font-bold text-base shadow-sm shrink-0">
            ₹
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-navy dark:text-white tracking-tight leading-none shrink-0">
                {getTabTitle()}
              </h1>
              <span className="px-1.5 py-0.5 rounded bg-navy/[0.04] dark:bg-white/[0.07] border border-lightGray dark:border-navy-light text-[10px] font-sans font-semibold tabular-nums text-navy/80 dark:text-gray-200 leading-none whitespace-nowrap">
                {ist.dateStr} · {ist.timeStr} IST
              </span>
            </div>
            <p className="text-[10px] uppercase font-medium text-teal dark:text-teal-light tracking-wider mt-1 truncate">
              {activeTab === 'cash' ? 'Denomination Counter' : 'Financial Utility'}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        {activeTab === 'cash' && (
          <div className="flex items-center gap-1.5 shrink-0">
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
    </header>
  );
};
