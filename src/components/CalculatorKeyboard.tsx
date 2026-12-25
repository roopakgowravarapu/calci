import React from 'react';
import { Delete, CornerDownRight, ChevronUp, Check } from 'lucide-react';

interface CalculatorKeyboardProps {
  headerLeft: React.ReactNode;
  headerRight: React.ReactNode;
  isNavigationDisabled?: boolean;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onNext: () => void;
  onPrev: () => void;
  onDone: () => void;
}

/**
 * Single reusable 4x4 built-in numeric keyboard used for both normal denomination
 * quantity entry and Add/Remove batch adjustment input.
 */
export const CalculatorKeyboard: React.FC<CalculatorKeyboardProps> = ({
  headerLeft,
  headerRight,
  isNavigationDisabled = false,
  onDigit,
  onBackspace,
  onClear,
  onNext,
  onPrev,
  onDone,
}) => {
  const digitButtonClass =
    'h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card';

  return (
    <div
      className="pt-1.5 border-t border-lightGray dark:border-navy-light space-y-1.5"
      role="region"
      aria-label="Cash Quantity Keypad"
    >
      <div className="flex items-center justify-between px-1 text-[11px] font-mono text-gray-600 dark:text-gray-300">
        <span className="font-semibold truncate">{headerLeft}</span>
        <span className="font-bold text-totalGreen dark:text-emerald-400 shrink-0 ml-2">
          {headerRight}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1 select-none">
        {/* Row 1: 1 | 2 | 3 | Backspace */}
        <button type="button" onClick={() => onDigit('1')} className={digitButtonClass}>
          1
        </button>
        <button type="button" onClick={() => onDigit('2')} className={digitButtonClass}>
          2
        </button>
        <button type="button" onClick={() => onDigit('3')} className={digitButtonClass}>
          3
        </button>
        <button
          type="button"
          onClick={onBackspace}
          className="h-9 rounded bg-lightGray-bg dark:bg-navy-card border border-lightGray dark:border-navy-light flex items-center justify-center text-navy dark:text-gray-200 active:bg-gray-200 dark:active:bg-navy"
          aria-label="Backspace"
        >
          <Delete className="w-4 h-4" />
        </button>

        {/* Row 2: 4 | 5 | 6 | Clear */}
        <button type="button" onClick={() => onDigit('4')} className={digitButtonClass}>
          4
        </button>
        <button type="button" onClick={() => onDigit('5')} className={digitButtonClass}>
          5
        </button>
        <button type="button" onClick={() => onDigit('6')} className={digitButtonClass}>
          6
        </button>
        <button
          type="button"
          onClick={onClear}
          className="h-9 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs font-bold text-actionRed active:bg-red-100"
        >
          Clear
        </button>

        {/* Row 3: 7 | 8 | 9 | Next */}
        <button type="button" onClick={() => onDigit('7')} className={digitButtonClass}>
          7
        </button>
        <button type="button" onClick={() => onDigit('8')} className={digitButtonClass}>
          8
        </button>
        <button type="button" onClick={() => onDigit('9')} className={digitButtonClass}>
          9
        </button>
        <button
          type="button"
          onClick={() => {
            if (!isNavigationDisabled) onNext();
          }}
          disabled={isNavigationDisabled}
          className="h-9 rounded bg-teal-subtle dark:bg-teal-subtleDark border border-teal/30 flex items-center justify-center gap-1 text-xs font-bold text-teal active:opacity-80 disabled:opacity-35 disabled:pointer-events-none"
          aria-label="Next denomination"
        >
          <span>Next</span>
          <CornerDownRight className="w-3.5 h-3.5" />
        </button>

        {/* Row 4: 00 | 0 | Prev | Done */}
        <button
          type="button"
          onClick={() => onDigit('00')}
          className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-xs font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
        >
          00
        </button>
        <button type="button" onClick={() => onDigit('0')} className={digitButtonClass}>
          0
        </button>
        <button
          type="button"
          onClick={() => {
            if (!isNavigationDisabled) onPrev();
          }}
          disabled={isNavigationDisabled}
          className="h-9 rounded bg-lightGray-bg dark:bg-navy-card border border-lightGray dark:border-navy-light flex items-center justify-center gap-0.5 text-xs font-semibold text-navy dark:text-gray-200 active:bg-gray-200 dark:active:bg-navy disabled:opacity-35 disabled:pointer-events-none"
          aria-label="Previous denomination"
        >
          <ChevronUp className="w-3.5 h-3.5" />
          <span>Prev</span>
        </button>
        <button
          type="button"
          onClick={onDone}
          className="h-9 rounded bg-teal hover:bg-teal-dark text-white flex items-center justify-center gap-1 text-xs font-bold active:scale-[0.98]"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Done</span>
        </button>
      </div>
    </div>
  );
};
