import React, { useState, useEffect, useMemo } from 'react';
import { Share2, FileText, Image as ImageIcon, Copy, Download, X, Check, Loader2 } from 'lucide-react';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { generateReceiptImage } from '../utils/imageGenerator';
import { generateTextSummary } from '../utils/formatters';

interface ShareSheetProps {
  isOpen: boolean;
  onClose: () => void;
  items: { denomination: number; quantity: number; amount: number }[];
  totalNotes: number;
  grandTotal: number;
  currencySymbol: string;
  includeDateTime: boolean;
  onShowToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const ShareSheet: React.FC<ShareSheetProps> = ({
  isOpen,
  onClose,
  items,
  totalNotes,
  grandTotal,
  currencySymbol,
  includeDateTime,
  onShowToast,
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Fresh timestamp every time the sheet opens
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  useEffect(() => {
    if (isOpen) {
      setCurrentDate(new Date());
    }
  }, [isOpen]);

  // Generate preview whenever sheet opens or items change
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsGenerating(true);

    generateReceiptImage({
      items,
      totalNotes,
      grandTotal,
      currencySymbol,
      includeDateTime,
      date: currentDate,
    })
      .then((res) => {
        if (isMounted) {
          setImagePreview(res.dataUrl);
          setImageBlob(res.blob);
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.error('Failed to generate image preview', err);
        if (isMounted) setIsGenerating(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, items, totalNotes, grandTotal, currencySymbol, includeDateTime, currentDate]);

  const textSummary = useMemo(() => {
    return generateTextSummary(
      items,
      totalNotes,
      grandTotal,
      currencySymbol,
      includeDateTime,
      currentDate
    );
  }, [items, totalNotes, grandTotal, currencySymbol, includeDateTime, currentDate]);

  if (!isOpen) return null;

  // 1. Share as Text
  const handleShareText = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: 'CASH SUMMARY',
          text: textSummary,
          dialogTitle: 'Share Cash Summary',
        });
        onShowToast('success', 'Shared successfully');
      } else if (navigator.share) {
        await navigator.share({
          title: 'CASH SUMMARY',
          text: textSummary,
        });
        onShowToast('success', 'Shared successfully');
      } else {
        await navigator.clipboard.writeText(textSummary);
        onShowToast('success', 'Copied text to clipboard');
      }
      onClose();
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(textSummary);
          onShowToast('info', 'Copied text to clipboard (Share unavailable)');
          onClose();
        } catch {
          onShowToast('error', 'Could not share text');
        }
      }
    }
  };

  // 2. Share as Image
  const handleShareImage = async () => {
    if (!imageBlob || !imagePreview) {
      onShowToast('info', 'Please wait for image generation...');
      return;
    }

    try {
      const fileName = `sumnote_cash_${Date.now()}.png`;
      const file = new File([imageBlob], fileName, { type: 'image/png' });

      if (Capacitor.isNativePlatform()) {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'CASH SUMMARY',
            text: `GRAND TOTAL: ${currencySymbol}${grandTotal.toLocaleString('en-IN')}`,
          });
          onShowToast('success', 'Image shared successfully');
          onClose();
          return;
        }

        await Share.share({
          title: 'CASH SUMMARY',
          text: textSummary,
          dialogTitle: 'Share Calculation',
        });
        onShowToast('success', 'Shared summary');
      } else if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'CASH SUMMARY',
          text: `GRAND TOTAL: ${currencySymbol}${grandTotal.toLocaleString('en-IN')}`,
        });
        onShowToast('success', 'Shared successfully');
        onClose();
      } else {
        handleDownloadImage();
        onShowToast('info', 'Image downloaded. You can now share it.');
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        handleDownloadImage();
        onShowToast('info', 'Downloaded image to device');
      }
    }
  };

  // 3. Copy Text
  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(textSummary);
      setCopied(true);
      onShowToast('success', 'Calculation text copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onShowToast('error', 'Failed to copy to clipboard');
    }
  };

  // 4. Download Image
  const handleDownloadImage = () => {
    if (!imagePreview) return;
    try {
      const a = document.createElement('a');
      a.href = imagePreview;
      a.download = `sumnote_cash_${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onShowToast('success', 'Image downloaded successfully');
    } catch {
      onShowToast('error', 'Failed to download image');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-md mx-auto bg-white dark:bg-navy rounded-t-2xl shadow-2xl border-t border-lightGray dark:border-navy-light overflow-hidden max-h-[92vh] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-sheet-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-lightGray dark:border-navy-light shrink-0">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-teal" />
            <h2 id="share-sheet-title" className="text-sm font-bold text-navy dark:text-white">
              Share Cash Summary
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
            aria-label="Close share sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content & Live Preview */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Card Preview */}
          <div className="bg-warmWhite dark:bg-navy-dark p-3 rounded-lg border border-lightGray dark:border-navy-light">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                Receipt Preview
              </span>
              <span className="text-[11px] font-semibold text-teal">
                {totalNotes} notes • {currencySymbol}{grandTotal.toLocaleString('en-IN')}
              </span>
            </div>

            {isGenerating ? (
              <div className="h-44 flex flex-col items-center justify-center gap-2 text-gray-400">
                <Loader2 className="w-6 h-6 animate-spin text-teal" />
                <span className="text-xs">Generating high-res receipt card...</span>
              </div>
            ) : imagePreview ? (
              <div className="relative rounded overflow-hidden border border-lightGray dark:border-navy-light shadow-sm max-h-52 bg-white">
                <img
                  src={imagePreview}
                  alt="SumNote Calculation Preview"
                  className="w-full h-auto object-contain"
                />
              </div>
            ) : null}
          </div>

          {/* Share Action Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Share as Text */}
            <button
              onClick={handleShareText}
              className="flex items-center gap-2.5 p-3 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-left transition-all active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-navy dark:text-white">Share as Text</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">
                  WhatsApp, SMS, Telegram
                </p>
              </div>
            </button>

            {/* Share as Image */}
            <button
              onClick={handleShareImage}
              disabled={isGenerating}
              className="flex items-center gap-2.5 p-3 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-left transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <div className="w-9 h-9 rounded bg-mint dark:bg-mint-dark text-teal dark:text-emerald-300 flex items-center justify-center shrink-0">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-navy dark:text-white">Share as Image</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">
                  HD Receipt Card
                </p>
              </div>
            </button>

            {/* Copy Text */}
            <button
              onClick={handleCopyText}
              className="flex items-center gap-2.5 p-3 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-left transition-all active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded bg-lightGray-bg dark:bg-navy-card text-gray-600 dark:text-gray-300 flex items-center justify-center shrink-0">
                {copied ? <Check className="w-4 h-4 text-totalGreen" /> : <Copy className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-xs font-bold text-navy dark:text-white">
                  {copied ? 'Copied!' : 'Copy Text'}
                </p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">
                  To Clipboard
                </p>
              </div>
            </button>

            {/* Download Image */}
            <button
              onClick={handleDownloadImage}
              disabled={isGenerating || !imagePreview}
              className="flex items-center gap-2.5 p-3 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-left transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <div className="w-9 h-9 rounded bg-lightGray-bg dark:bg-navy-card text-gray-600 dark:text-gray-300 flex items-center justify-center shrink-0">
                <Download className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-navy dark:text-white">Download Image</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">
                  Save to Gallery
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark">
          <button
            onClick={onClose}
            className="w-full py-2.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-navy dark:hover:text-white text-center"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
