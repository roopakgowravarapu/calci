import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed top-[max(0.65rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1.5 w-auto max-w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast,
  onDismiss,
}) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 2800);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const bgStyles = {
    success: 'bg-[#172033] text-white border-l-4 border-totalGreen',
    error: 'bg-[#172033] text-white border-l-4 border-actionRed',
    info: 'bg-[#172033] text-white border-l-4 border-teal',
  }[toast.type];

  const icons = {
    success: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
    error: <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />,
    info: <Info className="w-3.5 h-3.5 text-teal-light shrink-0" />,
  }[toast.type];

  return (
    <div
      className={`pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded shadow-md text-[11px] font-medium tracking-wide transition-all duration-200 animate-in fade-in slide-in-from-top-2 ${bgStyles}`}
      role="status"
    >
      {icons}
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-gray-400 hover:text-white p-0.5"
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
};

