import React from 'react';
import { Calendar, Clock, Check, X } from 'lucide-react';

interface DateTimePromptModalProps {
  isOpen: boolean;
  onSelect: (includeDateTime: boolean) => void;
  onClose: () => void;
}

export const DateTimePromptModal: React.FC<DateTimePromptModalProps> = ({
  isOpen,
  onSelect,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-xl shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="datetime-prompt-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-lightGray dark:border-navy-light">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <h2 id="datetime-prompt-title" className="text-sm font-bold text-navy dark:text-white">
              Cash Summary Date & Time
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            Would you like to include the date and time in your cash summary?
          </p>

          <div className="p-3 bg-warmWhite dark:bg-navy-dark rounded-lg border border-lightGray dark:border-navy-light text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-2">
            <Clock className="w-4 h-4 text-teal shrink-0" />
            <span>Example: 08 Nov 2026 at 12:03 pm</span>
          </div>

          <div className="space-y-2 pt-1">
            <button
              onClick={() => onSelect(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all shadow-xs"
            >
              <Check className="w-4 h-4" />
              <span>Yes, include date and time</span>
            </button>

            <button
              onClick={() => onSelect(false)}
              className="w-full py-2.5 px-4 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-card hover:border-gray-400 active:scale-[0.98] text-darkText dark:text-gray-200 text-xs font-semibold transition-all"
            >
              No, hide date and time
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-[10px] text-gray-400 text-center">
          You can change this preference anytime in Settings.
        </div>
      </div>
    </div>
  );
};
