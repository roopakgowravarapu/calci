import React from 'react';
import { Calendar, Clock, Check, X } from 'lucide-react';

interface DateTimePromptModalProps {
  isOpen: boolean;
  onSelect: (include: boolean) => void;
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
        className="w-full max-w-sm bg-white dark:bg-navy rounded-lg shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="datetime-prompt-title"
      >
        {/* Header */}
        <div className="p-5 pb-3">
          <div className="w-10 h-10 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center mb-3">
            <Clock className="w-5 h-5" />
          </div>
          <h2 id="datetime-prompt-title" className="text-sm font-bold text-navy dark:text-white leading-snug">
            Do you want to include date and time in your cash summary?
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
            Format: e.g. 08 Nov 2026 at 12:03 pm. This preference will be remembered in Settings.
          </p>
        </div>

        {/* Options */}
        <div className="p-5 pt-2 space-y-2.5">
          <button
            onClick={() => onSelect(true)}
            className="w-full flex items-center justify-between p-3 rounded border border-teal bg-teal-subtle/50 dark:bg-teal-subtleDark/50 text-left hover:bg-teal-subtle dark:hover:bg-teal-subtleDark transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-teal shrink-0" />
              <span className="text-xs font-bold text-navy dark:text-white">
                Yes, include date and time
              </span>
            </div>
          </button>

          <button
            onClick={() => onSelect(false)}
            className="w-full flex items-center justify-between p-3 rounded border border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-left hover:border-gray-400 transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <X className="w-4 h-4 text-gray-400 shrink-0" />
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                No, exclude date and time
              </span>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-lightGray dark:border-navy-light bg-warmWhite/50 dark:bg-navy-dark/50 flex justify-end">
          <button
            onClick={onClose}
            className="text-xs font-medium text-gray-500 hover:text-navy dark:hover:text-gray-200"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
