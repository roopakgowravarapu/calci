import React, { useState } from 'react';
import { X, Plus, AlertCircle, RotateCcw } from 'lucide-react';

interface AddDenominationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (value: number) => { success: boolean; error?: string };
  onRestoreDefaults: () => void;
  currencySymbol: string;
}

export const AddDenominationModal: React.FC<AddDenominationModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  onRestoreDefaults,
  currencySymbol,
}) => {
  const [valInput, setValInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(valInput.trim(), 10);
    if (isNaN(num) || num <= 0) {
      setError('Please enter a valid positive denomination value.');
      return;
    }

    const result = onAdd(num);
    if (!result.success) {
      setError(result.error || 'Failed to add denomination.');
      return;
    }

    setValInput('');
    setError(null);
    onClose();
  };

  const quickPresets = [5000, 10000, 20000, 50000];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-lightGray dark:border-navy-light">
          <h2 id="modal-title" className="text-sm font-bold text-navy dark:text-white">
            Add Custom Denomination
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Denomination Value ({currencySymbol})
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3 font-semibold text-gray-500 dark:text-gray-400">
                {currencySymbol}
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                autoFocus
                placeholder="e.g. 5000"
                value={valInput}
                onChange={(e) => {
                  setValInput(e.target.value);
                  setError(null);
                }}
                className="w-full pl-8 pr-3 py-2.5 text-base font-semibold rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-darkText dark:text-white focus:outline-none focus:border-teal"
              />
            </div>
          </div>

          {/* Quick Presets */}
          <div>
            <span className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              Quick Suggestions
            </span>
            <div className="flex flex-wrap gap-2">
              {quickPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setValInput(preset.toString())}
                  className="px-2.5 py-1 text-xs font-medium rounded border border-lightGray dark:border-navy-light bg-lightGray-bg dark:bg-navy-card text-darkText dark:text-gray-200 hover:border-teal transition-colors"
                >
                  +{currencySymbol}{preset.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 p-2.5 rounded bg-red-50 dark:bg-red-950/40 text-actionRed text-xs font-medium border border-red-200 dark:border-red-900/50">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Restore default denominations list? (2000, 500, 200, 100, 50, 20, 10, 5, 2, 1)')) {
                  onRestoreDefaults();
                  onClose();
                }
              }}
              className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-navy dark:hover:text-gray-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Defaults</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-lightGray-bg dark:hover:bg-navy-card rounded transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded bg-teal text-white hover:bg-teal-dark active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Denomination</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

