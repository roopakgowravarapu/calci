import React from 'react';
import { Minus, Plus, Share2, BookmarkPlus, RotateCcw } from 'lucide-react';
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
  // Totals Calculation
  const totalNotes = denominations.reduce((acc, d) => acc + (quantities[d.id] || 0), 0);
  const grandTotal = denominations.reduce(
    (acc, d) => acc + d.value * (quantities[d.id] || 0),
    0
  );

  const handleInputChange = (id: string, text: string) => {
    if (text === '') {
      onChangeQuantity(id, 0);
      return;
    }
    const clean = text.replace(/[^0-9]/g, '');
    const num = parseInt(clean, 10);
    if (!isNaN(num) && num >= 0) {
      onChangeQuantity(id, num);
    }
  };

  const handleStep = (id: string, delta: number) => {
    const curr = quantities[id] || 0;
    const next = Math.max(0, curr + delta);
    onChangeQuantity(id, next);
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-3.5rem-3.5rem)] pb-36 w-full max-w-full overflow-x-hidden">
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
      <div className="w-full max-w-md mx-auto px-2 sm:px-3 pt-2">
        {/* Table Header - Exactly 3 Columns with responsive widths */}
        <div className="flex items-center px-2 py-2 text-[10px] sm:text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-lightGray dark:border-navy-light select-none">
          <div className="w-[30%] text-left truncate">Denomination</div>
          <div className="w-[40%] text-center truncate">Quantity</div>
          <div className="w-[30%] text-right truncate">Amount</div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-lightGray dark:divide-navy-light/60">
          {denominations.map((item) => {
            const qty = quantities[item.id] ?? 0;
            const amount = item.value * qty;
            const hasQty = qty > 0;

            return (
              <div
                key={item.id}
                className={`flex items-center px-1.5 sm:px-2 py-1.5 sm:py-2 transition-colors ${
                  hasQty
                    ? 'bg-mint/20 dark:bg-mint/5'
                    : 'hover:bg-lightGray-bg/40 dark:hover:bg-navy-card/40'
                }`}
              >
                {/* Column 1: Denomination (30% width) */}
                <div className="w-[30%] flex items-center gap-1 min-w-0 pr-1">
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
                    <span className="font-bold text-sm sm:text-base text-navy dark:text-white font-mono tracking-tight leading-none truncate">
                      {currencySymbol}{formatNumberOnly(item.value)}
                    </span>
                    {item.isCustom && (
                      <span className="text-[8px] text-teal font-medium tracking-tight mt-0.5">
                        custom
                      </span>
                    )}
                  </div>
                </div>

                {/* Column 2: Quantity (40% width, centered micro stepper) */}
                <div className="w-[40%] flex items-center justify-center px-0.5">
                  <div className="flex items-center w-full max-w-[104px] bg-white dark:bg-navy-dark rounded border border-lightGray-border dark:border-navy-light focus-within:border-teal dark:focus-within:border-teal transition-all shadow-2xs">
                    <button
                      type="button"
                      onClick={() => handleStep(item.id, -1)}
                      disabled={qty <= 0}
                      className="w-6 sm:w-7 h-7 sm:h-8 flex items-center justify-center text-gray-500 hover:text-darkText dark:hover:text-white disabled:opacity-25 disabled:pointer-events-none active:bg-gray-100 dark:active:bg-navy shrink-0"
                      aria-label={`Decrease ${item.value}`}
                    >
                      <Minus className="w-2.5 sm:w-3 h-2.5 sm:h-3" />
                    </button>

                    <input
                      type="number"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      min="0"
                      step="1"
                      value={qty === 0 ? '' : qty}
                      placeholder="0"
                      onChange={(e) => handleInputChange(item.id, e.target.value)}
                      onFocus={(e) => e.target.select()}
                      className="w-full min-w-0 text-center font-bold text-xs sm:text-sm text-navy dark:text-white bg-transparent py-0.5 px-0.5 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-mono"
                      aria-label={`Quantity for ${currencySymbol}${item.value}`}
                    />

                    <button
                      type="button"
                      onClick={() => handleStep(item.id, 1)}
                      className="w-6 sm:w-7 h-7 sm:h-8 flex items-center justify-center text-gray-500 hover:text-darkText dark:hover:text-white active:bg-gray-100 dark:active:bg-navy shrink-0"
                      aria-label={`Increase ${item.value}`}
                    >
                      <Plus className="w-2.5 sm:w-3 h-2.5 sm:h-3" />
                    </button>
                  </div>
                </div>

                {/* Column 3: Amount (30% width, right aligned) */}
                <div className="w-[30%] text-right pl-1 min-w-0">
                  <span
                    className={`font-mono text-xs sm:text-sm tracking-tight truncate block ${
                      amount > 0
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

      {/* Prominent Sticky Grand Total Section at Bottom */}
      <div className="fixed bottom-14 left-0 right-0 z-30 bg-white/95 dark:bg-navy/95 backdrop-blur-md border-t border-lightGray dark:border-navy-light px-2.5 sm:px-4 py-2.5 sm:py-3 shadow-lg">
        <div className="max-w-md mx-auto space-y-2">
          {/* Main Total Card (Navy with crisp contrast) */}
          <div className="bg-navy dark:bg-navy-dark rounded-lg p-2.5 sm:p-3 text-white shadow-md">
            <div className="flex items-center justify-between">
              {/* Total Pieces */}
              <div>
                <span className="block text-[9px] sm:text-[10px] uppercase font-semibold text-gray-400 tracking-wider">
                  Total Notes
                </span>
                <span className="font-mono text-lg sm:text-xl font-bold text-warmWhite">
                  {formatNumberOnly(totalNotes)}
                </span>
              </div>

              {/* Grand Total */}
              <div className="text-right">
                <span className="block text-[9px] sm:text-[10px] uppercase font-bold text-teal-light tracking-wider">
                  Grand Total
                </span>
                <span className="font-mono text-xl sm:text-2xl font-extrabold text-emerald-400 tracking-tight">
                  {formatCurrency(grandTotal, currencySymbol)}
                </span>
              </div>
            </div>

            {/* Number in words */}
            {showNumberWords && grandTotal > 0 && (
              <div className="mt-1.5 pt-1.5 border-t border-white/10 text-[10px] sm:text-[11px] text-gray-300 italic truncate font-sans">
                {numberToWords(grandTotal, currencySymbol)}
              </div>
            )}
          </div>

          {/* Action Buttons Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={onOpenShare}
              disabled={grandTotal === 0 && totalNotes === 0}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 rounded bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all disabled:opacity-40 disabled:pointer-events-none shadow-xs"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Share Summary</span>
            </button>

            <button
              onClick={onOpenSaveNoteDialog}
              disabled={grandTotal === 0 && totalNotes === 0}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-card hover:border-teal text-darkText dark:text-gray-200 text-xs font-semibold transition-all disabled:opacity-40 disabled:pointer-events-none shrink-0"
              title="Save current calculation as a note"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-teal shrink-0" />
              <span>Save Note</span>
            </button>

            {totalNotes > 0 && (
              <button
                onClick={onResetQuantities}
                className="py-2 px-2 sm:px-2.5 rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-card text-gray-500 hover:text-actionRed dark:hover:text-red-400 text-xs transition-colors shrink-0"
                title="Reset Quantities"
                aria-label="Clear all quantities"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
