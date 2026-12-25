// Built-in compact Android keypad with Grand Total docked above and small Add/Remove notes popup
import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import {
  Minus,
  Plus,
  Share2,
  BookmarkPlus,
  RotateCcw,
} from 'lucide-react';
import { DenominationItem, QuantityMap } from '../types';
import { formatCurrency, formatNumberOnly, numberToWords } from '../utils/formatters';
import { CalculatorKeyboard } from './CalculatorKeyboard';

interface CashCalculatorProps {
  denominations: DenominationItem[];
  quantities: QuantityMap;
  onChangeQuantity: (denomId: string, qty: number) => void;
  onRemoveDenomination: (denomId: string) => void;
  isEditMode: boolean;
  onOpenAddModal: () => void;
  currencySymbol: string;
  showNumberWords: boolean;
  onOpenShare: () => void;
  onOpenSaveNoteDialog: () => void;
  onResetQuantities: () => void;
  onRegisterBackHandler?: (handler: (() => boolean) | null) => void;
}

export const CashCalculator: React.FC<CashCalculatorProps> = ({
  denominations,
  quantities,
  onChangeQuantity,
  onRemoveDenomination,
  isEditMode,
  onOpenAddModal,
  currencySymbol,
  showNumberWords,
  onOpenShare,
  onOpenSaveNoteDialog,
  onResetQuantities,
  onRegisterBackHandler,
}) => {
  const [activeDenomId, setActiveDenomId] = useState<string | null>(null);
  const [adjustDenomId, setAdjustDenomId] = useState<string | null>(null);
  const [adjustStr, setAdjustStr] = useState<string>('');
  const [popupPos, setPopupPos] = useState<{ top: number; right: number }>({ top: 120, right: 12 });
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dockRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);

  // Totals Calculation
  const totalNotes = denominations.reduce((acc, d) => acc + (quantities[d.id] || 0), 0);
  const grandTotal = denominations.reduce(
    (acc, d) => acc + d.value * (quantities[d.id] || 0),
    0
  );

  const closeKeypad = useCallback(() => {
    setActiveDenomId(null);
  }, []);

  const closeAdjustPopup = useCallback(() => {
    setAdjustDenomId(null);
    setAdjustStr('');
  }, []);

  // Close keypad or popup if active denomination was removed
  useEffect(() => {
    if (activeDenomId && !denominations.some((d) => d.id === activeDenomId)) {
      closeKeypad();
    }
    if (adjustDenomId && !denominations.some((d) => d.id === adjustDenomId)) {
      closeAdjustPopup();
    }
  }, [denominations, activeDenomId, adjustDenomId, closeKeypad, closeAdjustPopup]);

  // Smoothly scroll the active or adjusted denomination row into view above the compact keypad
  useEffect(() => {
    const targetId = adjustDenomId || activeDenomId;
    if (!targetId) return;
    const timer = setTimeout(() => {
      const el = rowRefs.current[targetId];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [activeDenomId, adjustDenomId]);

  const handleStep = (id: string, delta: number) => {
    const curr = quantities[id] || 0;
    const next = Math.max(0, curr + delta);
    onChangeQuantity(id, next);
    if (next === 0 && adjustDenomId === id) {
      closeAdjustPopup();
    }
  };

  const handleOpenQuantityKeypad = (id: string) => {
    setAdjustDenomId(null);
    setAdjustStr('');
    setActiveDenomId(id);
  };

  const handleOpenAdjustPopup = (id: string) => {
    const curr = quantities[id] || 0;
    if (curr <= 0) return;
    setActiveDenomId(id);
    setAdjustDenomId(id);
    setAdjustStr('');
  };

  const activeDenom = activeDenomId
    ? denominations.find((d) => d.id === activeDenomId) || null
    : null;
  const activeQty = activeDenom ? quantities[activeDenom.id] || 0 : 0;

  const adjustDenom = adjustDenomId
    ? denominations.find((d) => d.id === adjustDenomId) || null
    : null;
  const adjustBaseQty = adjustDenom ? quantities[adjustDenom.id] || 0 : 0;
  const adjustAmount = adjustStr === '' ? 0 : parseInt(adjustStr, 10) || 0;

  // Register Android back button dismissal priority (adjust pop-up first, then keypad)
  useEffect(() => {
    if (!onRegisterBackHandler) return;
    onRegisterBackHandler(() => {
      if (adjustDenomId) {
        closeAdjustPopup();
        return true;
      }
      if (activeDenomId) {
        closeKeypad();
        return true;
      }
      return false;
    });
    return () => onRegisterBackHandler(null);
  }, [onRegisterBackHandler, adjustDenomId, activeDenomId, closeAdjustPopup, closeKeypad]);

  // Anchor the compact Add/Remove pop-up near the selected row without overlapping the dock
  const updatePopupPosition = useCallback(() => {
    if (!adjustDenomId || typeof window === 'undefined') return;
    const rowEl = rowRefs.current[adjustDenomId];
    const dockEl = dockRef.current;
    const headerEl = document.querySelector('header');

    const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 58;
    const dockTop = dockEl ? dockEl.getBoundingClientRect().top : window.innerHeight - 320;
    const popupHeight = popupRef.current?.offsetHeight || 112;

    const minTop = headerBottom + 6;
    const maxTop = Math.max(minTop, dockTop - popupHeight - 8);

    let nextTop = minTop;
    if (rowEl) {
      const rowRect = rowEl.getBoundingClientRect();
      if (rowRect.bottom + 4 <= maxTop) {
        nextTop = Math.max(minTop, rowRect.bottom + 4);
      } else if (rowRect.top - popupHeight - 4 >= minTop) {
        nextTop = Math.min(maxTop, rowRect.top - popupHeight - 4);
      } else {
        nextTop = maxTop;
      }
    }

    const containerWidth = Math.min(window.innerWidth, 448);
    const rightGutter = Math.max(8, (window.innerWidth - containerWidth) / 2 + 8);

    setPopupPos({
      top: Math.round(nextTop),
      right: Math.round(rightGutter),
    });
  }, [adjustDenomId]);

  useLayoutEffect(() => {
    if (!adjustDenomId) return;
    updatePopupPosition();

    const frameIds: number[] = [];
    const timerIds: ReturnType<typeof setTimeout>[] = [];
    frameIds.push(requestAnimationFrame(updatePopupPosition));
    timerIds.push(setTimeout(updatePopupPosition, 90));
    timerIds.push(setTimeout(updatePopupPosition, 220));
    timerIds.push(setTimeout(updatePopupPosition, 360));

    window.addEventListener('scroll', updatePopupPosition, { passive: true });
    window.addEventListener('resize', updatePopupPosition);
    return () => {
      frameIds.forEach(cancelAnimationFrame);
      timerIds.forEach(clearTimeout);
      window.removeEventListener('scroll', updatePopupPosition);
      window.removeEventListener('resize', updatePopupPosition);
    };
  }, [adjustDenomId, updatePopupPosition]);

  const appendDigits = useCallback(
    (digits: string) => {
      if (!activeDenomId) return;
      const curr = quantities[activeDenomId] || 0;
      const currStr = curr === 0 ? '' : String(curr);
      const nextStr = (currStr + digits).slice(0, 9);
      const nextNum = parseInt(nextStr, 10);
      if (!isNaN(nextNum) && nextNum >= 0) {
        onChangeQuantity(activeDenomId, nextNum);
      }
    },
    [activeDenomId, quantities, onChangeQuantity]
  );

  const handleBackspace = useCallback(() => {
    if (!activeDenomId) return;
    const curr = quantities[activeDenomId] || 0;
    if (curr === 0) return;
    const str = String(curr);
    const nextStr = str.slice(0, -1);
    onChangeQuantity(activeDenomId, nextStr === '' ? 0 : parseInt(nextStr, 10));
  }, [activeDenomId, quantities, onChangeQuantity]);

  const handleClearActive = useCallback(() => {
    if (!activeDenomId) return;
    onChangeQuantity(activeDenomId, 0);
  }, [activeDenomId, onChangeQuantity]);

  const handleMoveRow = useCallback(
    (direction: 1 | -1) => {
      if (adjustDenomId) return;
      if (!activeDenomId || denominations.length === 0) return;
      const idx = denominations.findIndex((d) => d.id === activeDenomId);
      if (idx === -1) return;
      const nextIdx = (idx + direction + denominations.length) % denominations.length;
      setActiveDenomId(denominations[nextIdx].id);
    },
    [adjustDenomId, activeDenomId, denominations]
  );

  const appendAdjustDigits = useCallback((digits: string) => {
    setAdjustStr((prev) => {
      const next = (prev === '0' ? '' : prev) + digits;
      return next.replace(/^0+(?=\d)/, '').slice(0, 7);
    });
  }, []);

  const handleApplyAdjust = useCallback(
    (op: 'add' | 'sub') => {
      if (!adjustDenomId || adjustAmount <= 0) {
        closeAdjustPopup();
        return;
      }
      const next =
        op === 'add'
          ? adjustBaseQty + adjustAmount
          : Math.max(0, adjustBaseQty - adjustAmount);
      onChangeQuantity(adjustDenomId, next);
      closeAdjustPopup();
    },
    [adjustDenomId, adjustBaseQty, adjustAmount, onChangeQuantity, closeAdjustPopup]
  );

  // Unified input handlers routing the single calculator keyboard to active context
  const handleKeyboardDigit = useCallback(
    (digit: string) => {
      if (adjustDenomId) {
        appendAdjustDigits(digit);
      } else {
        appendDigits(digit);
      }
    },
    [adjustDenomId, appendAdjustDigits, appendDigits]
  );

  const handleKeyboardBackspace = useCallback(() => {
    if (adjustDenomId) {
      setAdjustStr((prev) => prev.slice(0, -1));
    } else {
      handleBackspace();
    }
  }, [adjustDenomId, handleBackspace]);

  const handleKeyboardClear = useCallback(() => {
    if (adjustDenomId) {
      setAdjustStr('');
    } else {
      handleClearActive();
    }
  }, [adjustDenomId, handleClearActive]);

  const handleKeyboardDone = useCallback(() => {
    if (adjustDenomId) {
      closeAdjustPopup();
    } else {
      closeKeypad();
    }
  }, [adjustDenomId, closeAdjustPopup, closeKeypad]);

  // Desktop / hardware keyboard support routed by active context
  useEffect(() => {
    if (adjustDenomId) {
      const onPopupKeyDown = (e: KeyboardEvent) => {
        if (e.key >= '0' && e.key <= '9') {
          e.preventDefault();
          appendAdjustDigits(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          setAdjustStr((prev) => prev.slice(0, -1));
        } else if (e.key === 'Delete') {
          e.preventDefault();
          setAdjustStr('');
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeAdjustPopup();
        }
      };
      window.addEventListener('keydown', onPopupKeyDown);
      return () => window.removeEventListener('keydown', onPopupKeyDown);
    }

    if (!activeDenomId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        appendDigits(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleClearActive();
      } else if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleMoveRow(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleMoveRow(-1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeKeypad();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    adjustDenomId,
    activeDenomId,
    appendAdjustDigits,
    closeAdjustPopup,
    appendDigits,
    handleBackspace,
    handleClearActive,
    handleMoveRow,
    closeKeypad,
  ]);

  const isKeypadOpen = Boolean(activeDenom || adjustDenom);

  return (
    <div
      className={`flex flex-col min-h-[calc(100vh-3.5rem-3.5rem)] w-full max-w-full overflow-x-hidden ${isKeypadOpen ? 'pb-[360px]' : 'pb-40'
        }`}
    >
      {/* Edit Mode Notice Banner */}
      {isEditMode && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/50 px-3 py-2 flex items-center justify-between text-[11px] sm:text-xs text-amber-800 dark:text-amber-200">
          <span>Tap minus (−) to remove a row.</span>
          <button
            onClick={onOpenAddModal}
            className="font-bold underline text-teal hover:text-teal-dark ml-2 shrink-0"
          >
            + Add New
          </button>
        </div>
      )}

      {/* Main 3-Column Denomination Table */}
      <div className="w-full max-w-md mx-auto px-1.5 sm:px-3 pt-2">
        {/* Table Header - Exactly 3 Columns with responsive widths */}
        <div className="flex items-center px-1.5 sm:px-2 py-2 text-[10px] sm:text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-lightGray dark:border-navy-light select-none">
          <div className="w-[28%] text-left truncate">Denomination</div>
          <div className="w-[45%] text-center truncate">Quantity</div>
          <div className="w-[27%] text-right truncate">Amount</div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-lightGray dark:divide-navy-light/60">
          {denominations.map((item) => {
            const qty = quantities[item.id] ?? 0;
            const amount = item.value * qty;
            const hasQty = qty > 0;
            const isActive = activeDenomId === item.id;
            const isAdjustingThis = adjustDenomId === item.id;

            return (
              <div
                key={item.id}
                ref={(el) => {
                  rowRefs.current[item.id] = el;
                }}
                className={`flex items-center px-1 sm:px-2 py-1.5 sm:py-2 transition-colors scroll-mt-16 ${isActive || isAdjustingThis
                    ? 'bg-teal-subtle/60 dark:bg-teal-subtleDark/60 ring-1 ring-inset ring-teal/50'
                    : hasQty
                      ? 'bg-mint/20 dark:bg-mint/5'
                      : 'hover:bg-lightGray-bg/40 dark:hover:bg-navy-card/40'
                  }`}
              >
                {/* Column 1: Denomination */}
                <div className="w-[28%] flex items-center gap-1 min-w-0 pr-1">
                  {isEditMode && (
                    <button
                      onClick={() => onRemoveDenomination(item.id)}
                      className="p-1 rounded text-white bg-actionRed hover:bg-actionRed-hover active:scale-95 transition-all shrink-0"
                      title={`Remove ${currencySymbol}${item.value}`}
                      aria-label={`Remove ${currencySymbol}${item.value}`}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                  )}

                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-[13px] sm:text-base text-navy dark:text-white font-mono tracking-tight leading-none truncate">
                      {currencySymbol}{formatNumberOnly(item.value)}
                    </span>
                    {item.isCustom && (
                      <span className="text-[8px] text-teal font-medium tracking-tight mt-0.5">
                        custom
                      </span>
                    )}
                  </div>
                </div>

                {/* Column 2: Quantity stepper + Add/Remove (+) popup button beside it */}
                <div className="w-[45%] flex items-center justify-center gap-1 px-0.5 min-w-0">
                  <div
                    className={`flex items-center flex-1 min-w-0 max-w-[98px] bg-white dark:bg-navy-dark rounded border transition-all shadow-2xs ${isActive
                        ? 'border-teal ring-1 ring-teal'
                        : 'border-lightGray-border dark:border-navy-light'
                      }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleStep(item.id, -1)}
                      disabled={qty <= 0}
                      className="w-5 sm:w-6 h-7 sm:h-8 flex items-center justify-center text-gray-500 hover:text-darkText dark:hover:text-white disabled:opacity-25 disabled:pointer-events-none active:bg-gray-100 dark:active:bg-navy shrink-0"
                      aria-label={`Decrease ${item.value}`}
                    >
                      <Minus className="w-2.5 sm:w-3 h-2.5 sm:h-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenQuantityKeypad(item.id)}
                      className={`w-full min-w-0 h-7 sm:h-8 text-center font-bold text-xs sm:text-sm bg-transparent px-0.5 font-mono truncate focus:outline-none ${qty === 0
                          ? 'text-gray-400 dark:text-gray-500'
                          : 'text-navy dark:text-white'
                        }`}
                      aria-label={`Quantity for ${currencySymbol}${item.value}`}
                    >
                      {qty === 0 ? '0' : formatNumberOnly(qty)}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStep(item.id, 1)}
                      className="w-5 sm:w-6 h-7 sm:h-8 flex items-center justify-center text-gray-500 hover:text-darkText dark:hover:text-white active:bg-gray-100 dark:active:bg-navy shrink-0"
                      aria-label={`Increase ${item.value}`}
                    >
                      <Plus className="w-2.5 sm:w-3 h-2.5 sm:h-3" />
                    </button>
                  </div>

                  {/* Plus (+) button beside quantity box — disabled when 0 */}
                  <button
                    type="button"
                    onClick={() => handleOpenAdjustPopup(item.id)}
                    disabled={qty <= 0}
                    title={
                      qty <= 0
                        ? 'Enter notes first to add or remove'
                        : `Add or remove notes from ${qty}`
                    }
                    aria-label={`Add or remove notes for ${currencySymbol}${item.value}`}
                    className={`w-7 sm:w-8 h-7 sm:h-8 rounded border flex items-center justify-center transition-all shrink-0 ${qty <= 0
                        ? 'border-lightGray dark:border-navy-light bg-gray-100/70 dark:bg-navy-dark/50 text-gray-300 dark:text-gray-600 cursor-not-allowed'
                        : 'border-teal/40 bg-teal-subtle/60 dark:bg-teal-subtleDark/60 text-teal hover:bg-teal hover:text-white active:scale-95'
                      }`}
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </div>

                {/* Column 3: Amount */}
                <div className="w-[27%] text-right pl-1 min-w-0">
                  <span
                    className={`font-mono text-xs sm:text-sm tracking-tight truncate block ${amount > 0
                        ? 'font-bold text-totalGreen dark:text-emerald-400'
                        : 'font-normal text-gray-400 dark:text-gray-500'
                      }`}
                  >
                    {currencySymbol}{formatNumberOnly(amount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty state if all denominations removed */}
        {denominations.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-3">
              No denominations in list.
            </p>
            <button
              onClick={onOpenAddModal}
              className="px-4 py-2 text-xs font-semibold rounded bg-teal text-white"
            >
              + Add Denomination
            </button>
          </div>
        )}
      </div>

      {/* Compact Add / Remove Pop-up Anchored Near Selected Denomination */}
      {adjustDenom && (
        <>
          {/* Subtle outside-tap layer (no heavy screen darkening; keyboard remains active at z-50) */}
          <div
            className="fixed inset-0 z-[45] bg-black/10"
            onClick={closeAdjustPopup}
            aria-hidden="true"
          />

          <div
            ref={popupRef}
            style={{ top: `${popupPos.top}px`, right: `${popupPos.right}px` }}
            className="fixed z-[48] w-[216px] bg-white dark:bg-navy rounded-md border border-lightGray-border dark:border-navy-light shadow-lg p-2.5"
            role="dialog"
            aria-modal="false"
            aria-labelledby="adjust-notes-title"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Denomination + Current Quantity */}
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span
                id="adjust-notes-title"
                className="font-bold font-mono text-navy dark:text-white"
              >
                {currencySymbol}{formatNumberOnly(adjustDenom.value)}
              </span>
              <span className="font-mono text-gray-500 dark:text-gray-400">
                Current: <strong className="text-navy dark:text-white">{formatNumberOnly(adjustBaseQty)}</strong>
              </span>
            </div>

            {/* Compact Non-Native Quantity Input (starts at 0 every open) */}
            <div className="px-2 py-1 rounded border border-teal bg-warmWhite dark:bg-navy-dark flex items-center justify-between mb-2 select-none">
              <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                Qty
              </span>
              <span
                className="font-mono text-sm font-bold text-navy dark:text-white"
                aria-live="polite"
              >
                {adjustStr === '' ? '0' : formatNumberOnly(adjustAmount)}
              </span>
            </div>

            {/* Only Two Primary Actions: Remove and Add */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleApplyAdjust('sub')}
                disabled={adjustAmount <= 0 || adjustBaseQty <= 0}
                className="py-1.5 px-2 rounded bg-actionRed hover:bg-actionRed-hover text-white text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98]"
              >
                <Minus className="w-3 h-3 shrink-0" />
                <span>Remove</span>
              </button>
              <button
                type="button"
                onClick={() => handleApplyAdjust('add')}
                disabled={adjustAmount <= 0}
                className="py-1.5 px-2 rounded bg-teal hover:bg-teal-dark text-white text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98]"
              >
                <Plus className="w-3 h-3 shrink-0" />
                <span>Add</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Bottom Sticky Dock: Grand Total + Actions + Single Reusable Calculator Keyboard */}
      <div
        ref={dockRef}
        className={`fixed left-0 right-0 bg-white/95 dark:bg-navy/95 backdrop-blur-md border-t border-lightGray dark:border-navy-light shadow-2xl ${isKeypadOpen
            ? 'bottom-0 z-50 px-2 sm:px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]'
            : 'bottom-14 z-30 px-2.5 sm:px-4 py-2.5 sm:py-3'
          }`}
      >
        <div className="max-w-md mx-auto space-y-2">
          {/* Main Total Card (Always visible — sits cleanly above keyboard) */}
          <div
            className={`bg-navy dark:bg-navy-dark rounded-lg text-white shadow-md ${isKeypadOpen ? 'p-2 sm:p-2.5' : 'p-2.5 sm:p-3'
              }`}
          >
            <div className="flex items-center justify-between">
              {/* Total Pieces */}
              <div>
                <span className="block text-[9px] sm:text-[10px] uppercase font-semibold text-gray-400 tracking-wider">
                  Total Notes
                </span>
                <span
                  className={`font-mono font-bold text-warmWhite ${isKeypadOpen ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
                    }`}
                >
                  {formatNumberOnly(totalNotes)}
                </span>
              </div>

              {/* Grand Total */}
              <div className="text-right">
                <span className="block text-[9px] sm:text-[10px] uppercase font-bold text-teal-light tracking-wider">
                  Grand Total
                </span>
                <span
                  className={`font-mono font-extrabold text-emerald-400 tracking-tight ${isKeypadOpen ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                    }`}
                >
                  {formatCurrency(grandTotal, currencySymbol)}
                </span>
              </div>
            </div>

            {/* Number in words */}
            {showNumberWords && grandTotal > 0 && (
              <div className="mt-1 pt-1 border-t border-white/10 text-[10px] sm:text-[11px] text-gray-300 italic truncate font-sans">
                {numberToWords(grandTotal, currencySymbol)}
              </div>
            )}
          </div>

          {/* Action Buttons Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => {
                closeAdjustPopup();
                closeKeypad();
                onOpenShare();
              }}
              disabled={grandTotal === 0 && totalNotes === 0}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 rounded bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all disabled:opacity-40 disabled:pointer-events-none shadow-xs"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Share Summary</span>
            </button>

            <button
              onClick={() => {
                closeAdjustPopup();
                closeKeypad();
                onOpenSaveNoteDialog();
              }}
              disabled={grandTotal === 0 && totalNotes === 0}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-card hover:border-teal text-darkText dark:text-gray-200 text-xs font-semibold transition-all disabled:opacity-40 disabled:pointer-events-none shrink-0"
              title="Save current calculation as a note"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-teal shrink-0" />
              <span>Save Note</span>
            </button>

            {totalNotes > 0 && (
              <button
                onClick={() => {
                  closeAdjustPopup();
                  closeKeypad();
                  onResetQuantities();
                }}
                className="py-2 px-2 sm:px-2.5 rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-card text-gray-500 hover:text-actionRed dark:hover:text-red-400 text-xs transition-colors shrink-0"
                title="Reset Quantities"
                aria-label="Clear all quantities"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Single Reusable Calculator Keyboard */}
          {isKeypadOpen && (
            <CalculatorKeyboard
              headerLeft={
                adjustDenom ? (
                  <>
                    Adjust{' '}
                    <strong className="text-navy dark:text-white">
                      {currencySymbol}{formatNumberOnly(adjustDenom.value)}
                    </strong>{' '}
                    (Current: {formatNumberOnly(adjustBaseQty)})
                  </>
                ) : activeDenom ? (
                  <>
                    Editing:{' '}
                    <strong className="text-navy dark:text-white">
                      {currencySymbol}{formatNumberOnly(activeDenom.value)}
                    </strong>{' '}
                    × {formatNumberOnly(activeQty)}
                  </>
                ) : null
              }
              headerRight={
                adjustDenom ? (
                  <span className="text-teal dark:text-teal-light">
                    Input: {adjustStr === '' ? '0' : formatNumberOnly(adjustAmount)}
                  </span>
                ) : activeDenom ? (
                  <>
                    = {currencySymbol}{formatNumberOnly(activeDenom.value * activeQty)}
                  </>
                ) : null
              }
              isNavigationDisabled={Boolean(adjustDenom)}
              onDigit={handleKeyboardDigit}
              onBackspace={handleKeyboardBackspace}
              onClear={handleKeyboardClear}
              onNext={() => handleMoveRow(1)}
              onPrev={() => handleMoveRow(-1)}
              onDone={handleKeyboardDone}
            />
          )}
        </div>
      </div>
    </div>
  );
};
