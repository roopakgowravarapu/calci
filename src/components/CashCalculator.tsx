// Built-in compact Android keypad with Grand Total docked above and small Add/Remove notes popup
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Minus,
  Plus,
  Share2,
  BookmarkPlus,
  RotateCcw,
  Delete,
  CornerDownRight,
  ChevronUp,
  Check,
  X,
} from 'lucide-react';
import { DenominationItem, QuantityMap } from '../types';
import { formatCurrency, formatNumberOnly, numberToWords } from '../utils/formatters';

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
}) => {
  const [activeDenomId, setActiveDenomId] = useState<string | null>(null);
  const [adjustDenomId, setAdjustDenomId] = useState<string | null>(null);
  const [adjustStr, setAdjustStr] = useState<string>('');
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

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

  // Smoothly scroll the active denomination row into view above the compact keypad
  useEffect(() => {
    if (!activeDenomId) return;
    const timer = setTimeout(() => {
      const el = rowRefs.current[activeDenomId];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [activeDenomId]);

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
    setActiveDenomId(id);
  };

  const handleOpenAdjustPopup = (id: string) => {
    const curr = quantities[id] || 0;
    if (curr <= 0) return;
    setActiveDenomId(null);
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
      if (!activeDenomId || denominations.length === 0) return;
      const idx = denominations.findIndex((d) => d.id === activeDenomId);
      if (idx === -1) return;
      const nextIdx = (idx + direction + denominations.length) % denominations.length;
      setActiveDenomId(denominations[nextIdx].id);
    },
    [activeDenomId, denominations]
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

  // Desktop / hardware keyboard support for main keypad and adjust popup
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
        } else if (e.key === '+' || e.key === 'Enter') {
          e.preventDefault();
          handleApplyAdjust('add');
        } else if (e.key === '-') {
          e.preventDefault();
          handleApplyAdjust('sub');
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
    handleApplyAdjust,
    closeAdjustPopup,
    appendDigits,
    handleBackspace,
    handleClearActive,
    handleMoveRow,
    closeKeypad,
  ]);

  return (
    <div
      className={`flex flex-col min-h-[calc(100vh-3.5rem-3.5rem)] w-full max-w-full overflow-x-hidden ${activeDenom ? 'pb-[360px]' : 'pb-40'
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

      {/* Tiny Add / Remove Notes Popup + Compact Bottom Keypad */}
      {adjustDenom && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-black/45">
          {/* Upper area centering the tiny popup cleanly above keypad */}
          <div
            className="flex-1 flex items-center justify-center p-3"
            onClick={closeAdjustPopup}
          >
            <div
              className="w-full max-w-[260px] bg-white dark:bg-navy rounded-xl border border-lightGray dark:border-navy-light shadow-2xl overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adjust-notes-title"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Compact Header */}
              <div className="flex items-center justify-between px-3 py-2 border-b border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark">
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <h3
                    id="adjust-notes-title"
                    className="text-xs font-bold text-navy dark:text-white shrink-0"
                  >
                    {currencySymbol}{formatNumberOnly(adjustDenom.value)}
                  </h3>
                  <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400 truncate">
                    ({formatNumberOnly(adjustBaseQty)} notes)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeAdjustPopup}
                  className="p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded shrink-0"
                  aria-label="Close"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Compact Input Display + Direct Remove / Add Actions */}
              <div className="p-2.5 space-y-2">
                <div className="px-2.5 py-2 rounded-lg bg-warmWhite dark:bg-navy-dark border border-lightGray-border dark:border-navy-light flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                    Notes
                  </span>
                  <span className="font-mono text-lg font-extrabold text-navy dark:text-white tracking-tight">
                    {adjustStr === '' ? '0' : formatNumberOnly(adjustAmount)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyAdjust('sub')}
                    disabled={adjustAmount <= 0}
                    className="py-2 px-2 rounded-lg bg-actionRed hover:bg-actionRed-hover text-white text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98]"
                  >
                    <Minus className="w-3.5 h-3.5 shrink-0" />
                    <span>Remove</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyAdjust('add')}
                    disabled={adjustAmount <= 0}
                    className="py-2 px-2 rounded-lg bg-totalGreen hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98]"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Compact 4-Column Bottom Keypad for Tiny Popup */}
          <div
            className="bg-white/95 dark:bg-navy/95 backdrop-blur-md border-t border-lightGray dark:border-navy-light px-2 sm:px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="max-w-md mx-auto grid grid-cols-4 gap-1 select-none">
              {['1', '2', '3'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendAdjustDigits(digit)}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAdjustStr((prev) => prev.slice(0, -1))}
                className="h-9 rounded bg-lightGray-bg dark:bg-navy-card border border-lightGray dark:border-navy-light flex items-center justify-center text-navy dark:text-gray-200 active:bg-gray-200 dark:active:bg-navy"
                aria-label="Backspace"
              >
                <Delete className="w-4 h-4" />
              </button>

              {['4', '5', '6'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendAdjustDigits(digit)}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAdjustStr('')}
                className="h-9 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs font-bold text-actionRed active:bg-red-100"
              >
                Clear
              </button>

              {['7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendAdjustDigits(digit)}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => appendAdjustDigits('00')}
                className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-xs font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
              >
                00
              </button>

              <button
                type="button"
                onClick={() => appendAdjustDigits('0')}
                className="col-span-2 h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
              >
                0
              </button>
              <button
                type="button"
                onClick={closeAdjustPopup}
                className="col-span-2 h-9 rounded bg-lightGray-bg dark:bg-navy-card border border-lightGray dark:border-navy-light text-xs font-semibold text-gray-600 dark:text-gray-300 active:bg-gray-200 dark:active:bg-navy"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sticky Dock: Grand Total + Actions (and Built-In Keypad when editing a quantity) */}
      <div
        className={`fixed left-0 right-0 bg-white/95 dark:bg-navy/95 backdrop-blur-md border-t border-lightGray dark:border-navy-light shadow-2xl ${activeDenom
            ? 'bottom-0 z-50 px-2 sm:px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]'
            : 'bottom-14 z-30 px-2.5 sm:px-4 py-2.5 sm:py-3'
          }`}
      >
        <div className="max-w-md mx-auto space-y-2">
          {/* Main Total Card (Always visible — sits on top of keypad when keypad is open) */}
          <div
            className={`bg-navy dark:bg-navy-dark rounded-lg text-white shadow-md ${activeDenom ? 'p-2 sm:p-2.5' : 'p-2.5 sm:p-3'
              }`}
          >
            <div className="flex items-center justify-between">
              {/* Total Pieces */}
              <div>
                <span className="block text-[9px] sm:text-[10px] uppercase font-semibold text-gray-400 tracking-wider">
                  Total Notes
                </span>
                <span
                  className={`font-mono font-bold text-warmWhite ${activeDenom ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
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
                  className={`font-mono font-extrabold text-emerald-400 tracking-tight ${activeDenom ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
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

          {/* Action Buttons Bar (Always visible above keypad so Share/Save are 1 tap away) */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => {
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

          {/* Compact 4-Column Built-In Android Keypad */}
          {activeDenom && (
            <div
              className="pt-1.5 border-t border-lightGray dark:border-navy-light space-y-1.5"
              role="region"
              aria-label="Cash Quantity Keypad"
            >
              <div className="flex items-center justify-between px-1 text-[11px] font-mono text-gray-600 dark:text-gray-300">
                <span className="font-semibold truncate">
                  Editing:{' '}
                  <strong className="text-navy dark:text-white">
                    {currencySymbol}{formatNumberOnly(activeDenom.value)}
                  </strong>{' '}
                  × {formatNumberOnly(activeQty)}
                </span>
                <span className="font-bold text-totalGreen dark:text-emerald-400 shrink-0 ml-2">
                  = {currencySymbol}{formatNumberOnly(activeDenom.value * activeQty)}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1 select-none">
                <button
                  type="button"
                  onClick={() => appendDigits('1')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={() => appendDigits('2')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  2
                </button>
                <button
                  type="button"
                  onClick={() => appendDigits('3')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  3
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  className="h-9 rounded bg-lightGray-bg dark:bg-navy-card border border-lightGray dark:border-navy-light flex items-center justify-center text-navy dark:text-gray-200 active:bg-gray-200 dark:active:bg-navy"
                  aria-label="Backspace"
                >
                  <Delete className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => appendDigits('4')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  4
                </button>
                <button
                  type="button"
                  onClick={() => appendDigits('5')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  5
                </button>
                <button
                  type="button"
                  onClick={() => appendDigits('6')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  6
                </button>
                <button
                  type="button"
                  onClick={handleClearActive}
                  className="h-9 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs font-bold text-actionRed active:bg-red-100"
                >
                  Clear
                </button>

                <button
                  type="button"
                  onClick={() => appendDigits('7')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  7
                </button>
                <button
                  type="button"
                  onClick={() => appendDigits('8')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  8
                </button>
                <button
                  type="button"
                  onClick={() => appendDigits('9')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  9
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveRow(1)}
                  className="h-9 rounded bg-teal-subtle dark:bg-teal-subtleDark border border-teal/30 flex items-center justify-center gap-1 text-xs font-bold text-teal active:opacity-80"
                  aria-label="Next denomination"
                >
                  <span>Next</span>
                  <CornerDownRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => appendDigits('00')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-xs font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  00
                </button>
                <button
                  type="button"
                  onClick={() => appendDigits('0')}
                  className="h-9 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light font-mono text-sm font-bold text-navy dark:text-white active:bg-gray-200 dark:active:bg-navy-card"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveRow(-1)}
                  className="h-9 rounded bg-lightGray-bg dark:bg-navy-card border border-lightGray dark:border-navy-light flex items-center justify-center gap-0.5 text-xs font-semibold text-navy dark:text-gray-200 active:bg-gray-200 dark:active:bg-navy"
                  aria-label="Previous denomination"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={closeKeypad}
                  className="h-9 rounded bg-teal hover:bg-teal-dark text-white flex items-center justify-center gap-1 text-xs font-bold active:scale-[0.98]"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Done</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
