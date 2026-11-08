import React, { useState, useEffect } from 'react';
import { X, Check, Banknote, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

interface CashSnapshotData {
  totalNotes: number;
  grandTotal: number;
  entries: { denom: number; qty: number; amount: number }[];
}

interface AddNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (title: string, content: string, cashSnapshot?: CashSnapshotData) => void;
  initialTitle?: string;
  initialContent?: string;
  cashSnapshot?: CashSnapshotData | null;
  currencySymbol?: string;
}

export const AddNoteModal: React.FC<AddNoteModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTitle = '',
  initialContent = '',
  cashSnapshot = null,
  currencySymbol = '₹',
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setContent(initialContent);
      setError(null);
    }
  }, [isOpen, initialTitle, initialContent]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Note Title is required before saving.');
      return;
    }

    onSave(cleanTitle, content.trim(), cashSnapshot || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-note-title"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-lightGray dark:border-navy-light">
          <h2 id="add-note-title" className="text-sm font-bold text-navy dark:text-white">
            {cashSnapshot ? 'Save Calculation as Note' : 'Add Note'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Optional Cash Snapshot Pill */}
          {cashSnapshot && (
            <div className="p-2.5 rounded bg-teal-subtle dark:bg-teal-subtleDark border border-teal/20 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-teal dark:text-teal-light">
                <Banknote className="w-3.5 h-3.5" />
                Attached Calculation
              </span>
              <span className="font-mono font-bold text-totalGreen dark:text-emerald-400">
                {cashSnapshot.totalNotes} notes • {formatCurrency(cashSnapshot.grandTotal, currencySymbol)}
              </span>
            </div>
          )}

          {/* Note Title Field */}
          <div>
            <label className="block text-xs font-bold text-navy dark:text-white mb-1.5">
              Note Title <span className="text-actionRed">*</span>
            </label>
            <input
              type="text"
              autoFocus
              placeholder="e.g. November Cash Collection"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              className="w-full px-3 py-2 text-sm font-medium rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-darkText dark:text-white focus:outline-none focus:border-teal"
            />
          </div>

          {/* Note Content Field */}
          <div>
            <label className="block text-xs font-bold text-navy dark:text-white mb-1.5">
              Note Content
            </label>
            <textarea
              rows={4}
              placeholder="e.g. Received ₹8,000 from today's collection."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full p-3 text-xs leading-relaxed rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-darkText dark:text-white focus:outline-none focus:border-teal resize-none"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 p-2.5 rounded bg-red-50 dark:bg-red-950/40 text-actionRed text-xs font-medium border border-red-200 dark:border-red-900/50">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-lightGray dark:border-navy-light">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded border border-lightGray-border dark:border-navy-light text-gray-600 dark:text-gray-300 hover:bg-lightGray-bg dark:hover:bg-navy-card transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded bg-teal text-white hover:bg-teal-dark active:scale-95 transition-all shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Note</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
