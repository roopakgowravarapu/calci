import React, { useState } from 'react';
import { BookmarkPlus, X, Check, Edit3, ArrowLeft } from 'lucide-react';
import { formatDateLabel } from '../utils/formatters';

interface SaveNoteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (title?: string) => void;
  totalNotes: number;
  grandTotalFormatted: string;
}

export const SaveNoteDialog: React.FC<SaveNoteDialogProps> = ({
  isOpen,
  onClose,
  onSave,
  totalNotes,
  grandTotalFormatted,
}) => {
  const [step, setStep] = useState<'prompt' | 'input'>('prompt');
  const [customTitle, setCustomTitle] = useState('');

  if (!isOpen) return null;

  const handleSaveWithTitle = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = customTitle.trim() || `Cash Summary – ${formatDateLabel()}`;
    onSave(finalTitle);
    resetAndClose();
  };

  const handleSaveWithoutTitle = () => {
    const defaultTitle = `Cash Summary – ${formatDateLabel()}`;
    onSave(defaultTitle);
    resetAndClose();
  };

  const resetAndClose = () => {
    setStep('prompt');
    setCustomTitle('');
    onClose();
  };

  const quickPresets = [
    'Morning Cash Count',
    'Shop Collection',
    'November Expenses',
    'Daily Closing Balance',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-xl shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-note-dialog-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-lightGray dark:border-navy-light">
          <div className="flex items-center gap-2">
            {step === 'input' && (
              <button
                onClick={() => setStep('prompt')}
                className="p-1 text-gray-400 hover:text-darkText dark:hover:text-white rounded"
                aria-label="Back to prompt"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-8 h-8 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center">
              <BookmarkPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 id="save-note-dialog-title" className="text-sm font-bold text-navy dark:text-white">
                Save Cash Summary
              </h2>
              <p className="text-[10px] text-teal font-semibold">
                {totalNotes} notes • {grandTotalFormatted}
              </p>
            </div>
          </div>
          <button
            onClick={resetAndClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Initial Prompt */}
        {step === 'prompt' ? (
          <div className="p-5 space-y-4">
            <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed font-medium">
              Would you like to add a title to this note?
            </p>

            <div className="space-y-2 pt-1">
              {/* Option 1: Add Title */}
              <button
                onClick={() => setStep('input')}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all shadow-xs"
              >
                <Edit3 className="w-4 h-4" />
                <span>Add Title</span>
              </button>

              {/* Option 2: Save Without Title */}
              <button
                onClick={handleSaveWithoutTitle}
                className="w-full py-2.5 px-4 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-card hover:border-teal active:scale-[0.98] text-darkText dark:text-gray-200 text-xs font-semibold transition-all"
              >
                Save Without Title
              </button>

              {/* Option 3: Cancel */}
              <button
                onClick={resetAndClose}
                className="w-full py-2 text-xs font-medium text-gray-500 hover:text-darkText dark:hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          /* Step 2: Custom Title Input */
          <form onSubmit={handleSaveWithTitle} className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Enter note title
              </label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. Daily Closing Balance"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-navy dark:text-white focus:outline-none focus:border-teal"
              />
            </div>

            {/* Example Presets */}
            <div>
              <span className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                Quick Suggestions
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCustomTitle(preset)}
                    className="px-2.5 py-1 text-[11px] font-medium rounded border border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-card text-darkText dark:text-gray-200 hover:border-teal"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-lightGray dark:border-navy-light">
              <button
                type="button"
                onClick={() => setStep('prompt')}
                className="px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-lightGray-bg dark:hover:bg-navy-card rounded"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded bg-teal text-white hover:bg-teal-dark active:scale-95"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
