import React, { useState } from 'react';
import { Smartphone, Share2, Download, Copy, Check, X, ExternalLink, AlertCircle, Loader2, MessageCircle } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import {
  shareApkViaWhatsApp,
  shareApkViaOtherApps,
  shareGitHubReleaseLink,
  GITHUB_RELEASES_URL,
} from '../utils/apkSharer';

interface ShareAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const ShareAppModal: React.FC<ShareAppModalProps> = ({
  isOpen,
  onClose,
  onShowToast,
}) => {
  const [isSharingWhatsApp, setIsSharingWhatsApp] = useState(false);
  const [isSharingOther, setIsSharingOther] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const isNative = Capacitor.isNativePlatform();

  // 1. Share APK via WhatsApp
  const handleShareWhatsApp = async () => {
    setIsSharingWhatsApp(true);
    setErrorMessage(null);

    const result = await shareApkViaWhatsApp();
    setIsSharingWhatsApp(false);

    if (result.success) {
      onShowToast('success', 'Opening WhatsApp...');
      onClose();
    } else if (result.isWeb) {
      handleDownloadApk();
      onShowToast('info', 'Web environment: APK downloaded. You can send it via WhatsApp Web.');
    } else {
      setErrorMessage(result.error || 'WhatsApp is not installed on this device.');
      onShowToast('error', result.error || 'WhatsApp not available.');
    }
  };

  // 2. Share APK via Other Apps (System Chooser)
  const handleShareOther = async () => {
    setIsSharingOther(true);
    setErrorMessage(null);

    const result = await shareApkViaOtherApps();
    setIsSharingOther(false);

    if (result.success) {
      onShowToast('success', 'Opening share menu...');
      onClose();
    } else if (result.isWeb) {
      handleDownloadApk();
      onShowToast('info', 'Web environment: APK downloaded.');
    } else {
      setErrorMessage(result.error || 'Failed to access installed APK file.');
      onShowToast('error', 'Could not share APK file.');
    }
  };

  // 3. Direct Download
  const handleDownloadApk = () => {
    try {
      const a = document.createElement('a');
      a.href = '/SumNote-v1.0.apk';
      a.download = 'SumNote-v1.0.apk';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onShowToast('success', 'Downloading SumNote APK (4.18 MB)...');
      onClose();
    } catch {
      onShowToast('error', 'Failed to start APK download');
    }
  };

  // 4. Share GitHub Releases Link
  const handleShareLink = async () => {
    const shared = await shareGitHubReleaseLink();
    if (shared) {
      onShowToast('success', 'Shared download link');
      onClose();
    } else {
      onShowToast('info', 'Download link copied to clipboard');
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  // 5. Copy Link
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(GITHUB_RELEASES_URL);
      setCopied(true);
      onShowToast('success', 'Download link copied to clipboard!');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onShowToast('error', 'Failed to copy link');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-xl shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-app-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-lightGray dark:border-navy-light">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-teal text-white flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h2 id="share-app-modal-title" className="text-sm font-bold text-navy dark:text-white">
                Share SumNote App
              </h2>
              <p className="text-[10px] text-teal font-medium">Send APK Document Directly</p>
            </div>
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
        <div className="p-4 sm:p-5 space-y-3">
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            Attach and share the installed <strong>SumNote APK</strong> file directly with friends:
          </p>

          {/* Option 1: Share APK via WhatsApp */}
          <button
            onClick={handleShareWhatsApp}
            disabled={isSharingWhatsApp}
            className="w-full flex items-center justify-between p-3 rounded-lg bg-[#25D366] hover:bg-[#20ba59] active:scale-[0.98] text-white transition-all shadow-xs disabled:opacity-50"
          >
            <div className="flex items-center gap-2.5">
              <MessageCircle className="w-5 h-5 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-bold leading-tight">Share APK via WhatsApp</p>
                <p className="text-[10px] text-emerald-100 leading-tight">
                  Direct document attachment
                </p>
              </div>
            </div>
            {isSharingWhatsApp ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded">
                WhatsApp
              </span>
            )}
          </button>

          {/* Option 2: Share APK via Other Apps */}
          <button
            onClick={handleShareOther}
            disabled={isSharingOther}
            className="w-full flex items-center justify-between p-3 rounded-lg bg-teal hover:bg-teal-dark active:scale-[0.98] text-white transition-all shadow-xs disabled:opacity-50"
          >
            <div className="flex items-center gap-2.5">
              <Share2 className="w-5 h-5 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-bold leading-tight">Share APK via Other Apps</p>
                <p className="text-[10px] text-teal-subtle leading-tight">
                  Telegram, Bluetooth, Quick Share, Gmail
                </p>
              </div>
            </div>
            {isSharingOther ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded">
                All Apps
              </span>
            )}
          </button>

          {/* Error notice if direct sharing fails */}
          {errorMessage && (
            <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start gap-2 text-[11px] text-actionRed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Notice</p>
                <p className="text-[10px] text-red-500/90">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Alternative Web Options */}
          <div className="space-y-1.5 pt-2 border-t border-lightGray dark:border-navy-light">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Download & Link Options
            </span>

            {/* Direct APK Download */}
            <button
              onClick={handleDownloadApk}
              className="w-full flex items-center justify-between p-2 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-darkText dark:text-gray-200 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Download className="w-3.5 h-3.5 text-teal" />
                <span>Download SumNote.apk (4.18 MB)</span>
              </div>
              <span className="text-[10px] text-gray-400">Direct</span>
            </button>

            {/* Share Release Link */}
            <button
              onClick={handleShareLink}
              className="w-full flex items-center justify-between p-2 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-darkText dark:text-gray-200 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <ExternalLink className="w-3.5 h-3.5 text-teal" />
                <span>Share Release Download Link</span>
              </div>
              <span className="text-[10px] text-gray-400">Web</span>
            </button>

            {/* Copy Release Link */}
            <button
              onClick={handleCopyLink}
              className="w-full flex items-center justify-between p-2 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-darkText dark:text-gray-200 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                {copied ? <Check className="w-3.5 h-3.5 text-totalGreen" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
                <span>{copied ? 'Link Copied!' : 'Copy Release Link'}</span>
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark">
          <button
            onClick={onClose}
            className="w-full py-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-darkText dark:hover:text-white text-center"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
