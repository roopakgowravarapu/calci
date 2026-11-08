import React, { useState, useEffect } from 'react';
import { Share2, FileText, Image as ImageIcon, Copy, Download, X, Check, Loader2, Calendar, FileCheck2 } from 'lucide-react';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { generateReceiptImage } from '../utils/imageGenerator';
import { generateTextSummary } from '../utils/formatters';
import { NoteItem } from '../types';

interface ShareSheetProps {
  isOpen: boolean;
  onClose: () => void;
  items: { denomination: number; quantity: number; amount: number }[];
  totalNotes: number;
  grandTotal: number;
  savedNotes: NoteItem[];
  includeDateTime: boolean;
  includeNote: boolean;
  onToggleDateTime: (include: boolean) => void;
  onToggleNote: (include: boolean) => void;
  onShowToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const ShareSheet: React.FC<ShareSheetProps> = ({
  isOpen,
  onClose,
  items,
  totalNotes,
  grandTotal,
  savedNotes,
  includeDateTime,
  includeNote,
  onToggleDateTime,
  onToggleNote,
  onShowToast,
}) => {
  const [selectedNoteId, setSelectedNoteId] = useState<string>(() =>
    savedNotes.length > 0 ? savedNotes[0].id : ''
  );
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Sync selected note if notes list changes
  useEffect(() => {
    if (savedNotes.length > 0 && !savedNotes.some((n) => n.id === selectedNoteId)) {
      setSelectedNoteId(savedNotes[0].id);
    }
  }, [savedNotes, selectedNoteId]);

  const selectedNote = savedNotes.find((n) => n.id === selectedNoteId);
  const noteContentToInclude = selectedNote ? selectedNote.title || selectedNote.content : '';

  // Generate image receipt dynamically based on latest calculation and independent checkboxes
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsGenerating(true);

    generateReceiptImage({
      items,
      totalNotes,
      grandTotal,
      includeDateTime,
      includeNote: includeNote && savedNotes.length > 0,
      noteText: noteContentToInclude,
      date: new Date(),
    })
      .then((res) => {
        if (isMounted) {
          setImagePreview(res.dataUrl);
          setImageBlob(res.blob);
          setImageBase64(res.base64);
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.error('Failed to generate image receipt', err);
        if (isMounted) {
          setIsGenerating(false);
          onShowToast('error', 'Could not generate receipt image');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, items, totalNotes, grandTotal, includeDateTime, includeNote, noteContentToInclude]);

  if (!isOpen) return null;

  const textSummary = generateTextSummary(
    items,
    totalNotes,
    grandTotal,
    includeDateTime,
    includeNote && savedNotes.length > 0,
    noteContentToInclude,
    new Date()
  );

  // 1. Share as Text
  const handleShareText = async () => {
    setIsSharing(true);
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: 'CASH SUMMARY',
          text: textSummary,
          dialogTitle: 'Share Cash Calculation',
        });
        onShowToast('success', 'Shared calculation text');
      } else if (navigator.share) {
        await navigator.share({
          title: 'CASH SUMMARY',
          text: textSummary,
        });
        onShowToast('success', 'Shared calculation text');
      } else {
        await navigator.clipboard.writeText(textSummary);
        onShowToast('success', 'Copied text to clipboard (Share unavailable)');
      }
      onClose();
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(textSummary);
          onShowToast('info', 'Text copied to clipboard');
          onClose();
        } catch {
          onShowToast('error', 'Could not share text');
        }
      }
    } finally {
      setIsSharing(false);
    }
  };

  // 2. Share as Image (Actual PNG file attachment)
  const handleShareImage = async () => {
    if (!imageBase64 || !imageBlob) {
      onShowToast('info', 'Please wait for image to finish generating...');
      return;
    }

    setIsSharing(true);
    try {
      const fileName = `SumNote_Cash_Summary_${Date.now()}.png`;

      if (Capacitor.isNativePlatform()) {
        try {
          await Filesystem.writeFile({
            path: fileName,
            data: imageBase64,
            directory: Directory.Cache,
          });

          const uriResult = await Filesystem.getUri({
            path: fileName,
            directory: Directory.Cache,
          });

          await Share.share({
            title: 'CASH SUMMARY',
            files: [uriResult.uri],
            dialogTitle: 'Share Cash Summary Image',
          });

          onShowToast('success', 'Image shared successfully');
          onClose();
        } catch (nativeErr: any) {
          if (nativeErr?.name === 'AbortError') return;
          console.error('Native image share failed', nativeErr);
          onShowToast('error', `Failed to share image: ${nativeErr?.message || 'Permission error'}`);
        }
      } else {
        // Web / Localhost
        const file = new File([imageBlob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'CASH SUMMARY',
          });
          onShowToast('success', 'Image shared successfully');
          onClose();
        } else {
          handleDownloadImage();
          onShowToast('info', 'Web Share file attachment not supported on this browser. Image downloaded.');
        }
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        console.error('Share as Image error', e);
        onShowToast('error', `Image sharing failed: ${e?.message || 'Unknown error'}`);
      }
    } finally {
      setIsSharing(false);
    }
  };

  // 3. Copy Text
  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(textSummary);
      setCopied(true);
      onShowToast('success', 'Summary copied to clipboard!');
      setTimeout(() => setCopied(false), 2200);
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
      a.download = `SumNote_Cash_Summary_${Date.now()}.png`;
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
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-lightGray dark:border-navy-light shrink-0">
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

        {/* Content & Options */}
        <div className="p-3.5 sm:p-4 overflow-y-auto space-y-3.5">
          {/* Checkboxes: Independent Date/Time & Include Note controls */}
          <div className="bg-warmWhite dark:bg-navy-dark p-3 rounded-lg border border-lightGray dark:border-navy-light space-y-2.5">
            {/* Checkbox 1: Include Date & Time */}
            <label className="flex items-center justify-between cursor-pointer select-none">
              <span className="text-xs font-semibold text-navy dark:text-gray-200 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-teal" />
                Include Date & Time
              </span>
              <input
                type="checkbox"
                checked={includeDateTime}
                onChange={(e) => onToggleDateTime(e.target.checked)}
                className="w-4 h-4 text-teal rounded border-lightGray dark:border-navy-light focus:ring-teal cursor-pointer"
              />
            </label>

            {/* Checkbox 2: Include Note */}
            <div className="pt-2 border-t border-lightGray dark:border-navy-light space-y-2">
              <label className="flex items-center justify-between cursor-pointer select-none">
                <span className="text-xs font-semibold text-navy dark:text-gray-200 flex items-center gap-2">
                  <FileCheck2 className="w-3.5 h-3.5 text-teal" />
                  Include Note
                </span>
                <input
                  type="checkbox"
                  checked={includeNote}
                  onChange={(e) => onToggleNote(e.target.checked)}
                  className="w-4 h-4 text-teal rounded border-lightGray dark:border-navy-light focus:ring-teal cursor-pointer"
                />
              </label>

              {/* Note Selector if Include Note is checked */}
              {includeNote && (
                <div className="pt-1">
                  {savedNotes.length > 0 ? (
                    <div>
                      <label className="block text-[10px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                        Select note to include:
                      </label>
                      <select
                        value={selectedNoteId}
                        onChange={(e) => setSelectedNoteId(e.target.value)}
                        className="w-full text-xs font-medium py-1.5 px-2 rounded border border-lightGray-border dark:border-navy-light bg-white dark:bg-navy text-darkText dark:text-white focus:outline-none focus:border-teal"
                      >
                        {savedNotes.map((note) => (
                          <option key={note.id} value={note.id}>
                            {note.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 italic bg-amber-50 dark:bg-amber-950/40 p-2 rounded border border-amber-200 dark:border-amber-900/40">
                      No saved notes available. Create a note in the Notes tab first.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Visual Receipt Preview */}
          <div className="bg-warmWhite dark:bg-navy-dark p-2.5 rounded-lg border border-lightGray dark:border-navy-light">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Receipt Preview
              </span>
              <span className="text-[11px] font-semibold text-teal font-mono">
                {totalNotes} notes • ₹{grandTotal.toLocaleString('en-IN')}
              </span>
            </div>

            {isGenerating ? (
              <div className="h-36 flex flex-col items-center justify-center gap-2 text-gray-400">
                <Loader2 className="w-5 h-5 animate-spin text-teal" />
                <span className="text-xs">Generating receipt...</span>
              </div>
            ) : imagePreview ? (
              <div className="relative rounded overflow-hidden border border-lightGray dark:border-navy-light shadow-2xs max-h-44 bg-white flex items-center justify-center p-1">
                <img
                  src={imagePreview}
                  alt="Cash Summary Receipt Preview"
                  className="w-full h-auto max-h-44 object-contain"
                />
              </div>
            ) : null}
          </div>

          {/* 4 Share Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            {/* Share as Text */}
            <button
              onClick={handleShareText}
              disabled={isSharing}
              className="flex items-center gap-2.5 p-2.5 sm:p-3 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-left transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <div className="w-8 h-8 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-navy dark:text-white truncate">Share as Text</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                  WhatsApp, SMS
                </p>
              </div>
            </button>

            {/* Share as Image */}
            <button
              onClick={handleShareImage}
              disabled={isGenerating || isSharing || !imagePreview}
              className="flex items-center gap-2.5 p-2.5 sm:p-3 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-left transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <div className="w-8 h-8 rounded bg-mint dark:bg-mint-dark text-teal dark:text-emerald-300 flex items-center justify-center shrink-0">
                {isSharing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImageIcon className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-navy dark:text-white truncate">Share as Image</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                  PNG Attachment
                </p>
              </div>
            </button>

            {/* Copy Text */}
            <button
              onClick={handleCopyText}
              className="flex items-center gap-2.5 p-2.5 sm:p-3 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-left transition-all active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded bg-lightGray-bg dark:bg-navy-card text-gray-600 dark:text-gray-300 flex items-center justify-center shrink-0">
                {copied ? <Check className="w-4 h-4 text-totalGreen" /> : <Copy className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-navy dark:text-white truncate">
                  {copied ? 'Copied!' : 'Copy Text'}
                </p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                  To Clipboard
                </p>
              </div>
            </button>

            {/* Download Image */}
            <button
              onClick={handleDownloadImage}
              disabled={isGenerating || !imagePreview}
              className="flex items-center gap-2.5 p-2.5 sm:p-3 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-left transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <div className="w-8 h-8 rounded bg-lightGray-bg dark:bg-navy-card text-gray-600 dark:text-gray-300 flex items-center justify-center shrink-0">
                <Download className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-navy dark:text-white truncate">Download Image</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                  Save to Gallery
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-navy dark:hover:text-white text-center"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
