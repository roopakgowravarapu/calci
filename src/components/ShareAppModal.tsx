import React, { useState } from 'react';
import { Smartphone, Share2, Download, Copy, Check, X, ExternalLink, AlertCircle, Loader2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { shareInstalledApk, shareGitHubReleaseLink, GITHUB_RELEASES_URL } from '../utils/apkSharer';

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
  const [isSharing, setIsSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nativeError, setNativeError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isNative = Capacitor.isNativePlatform();

  // 1. Share native APK file
  const handleShareApk = async () => {
    setIsSharing(true);
    setNativeError(null);

    const result = await shareInstalledApk();
    setIsSharing(false);

    if (result.success) {
      onShowToast('success', 'Opening APK share menu...');
      onClose();
    } else if (result.isWeb) {
      // In web browser, prompt download or link share
      onShowToast('info', 'In web browser. You can download the APK file directly or share the release link.');
    } else {
      setNativeError(result.error || 'Failed to access installed APK file.');
      onShowToast('error', 'Could not share APK directly. Use download link below.');
    }
  };

  // 2. Download APK directly (from bundled / public asset)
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

  // 3. Share GitHub Releases Link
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

  // 4. Copy Link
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
              <p className="text-[10px] text-teal font-medium">Send APK to Friends</p>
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
        <div className="p-4 sm:p-5 space-y-3.5">
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            Share the installed <strong>SumNote APK</strong> directly via WhatsApp, Telegram, Quick Share, Bluetooth, or Gmail.
          </p>

          {/* Primary Action: Share Installed APK File */}
          <button
            onClick={handleShareApk}
            disabled={isSharing}
            className="w-full flex items-center justify-between p-3 rounded-lg bg-teal hover:bg-teal-dark active:scale-[0.98] text-white transition-all shadow-xs disabled:opacity-50"
          >
            <div className="flex items-center gap-2.5">
              <Share2 className="w-4 h-4 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-bold leading-tight">Share APK File</p>
                <p className="text-[10px] text-teal-subtle leading-tight">
                  {isNative ? 'Native Android FileProvider' : 'Direct APK Transfer'}
                </p>
              </div>
            </div>
            {isSharing ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded">
                .APK
              </span>
            )}
          </button>

          {/* Native Error Notice if APK extraction fails */}
          {nativeError && (
            <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start gap-2 text-[11px] text-actionRed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Direct APK file sharing error</p>
                <p className="text-[10px] text-red-500/90">{nativeError}</p>
              </div>
            </div>
          )}

          {/* Secondary Actions */}
          <div className="space-y-2 pt-1 border-t border-lightGray dark:border-navy-light">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Alternative Options
            </span>

            {/* Download APK File */}
            <button
              onClick={handleDownloadApk}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-darkText dark:text-gray-200 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Download className="w-4 h-4 text-teal" />
                <span>Download SumNote.apk (4.18 MB)</span>
              </div>
              <span className="text-[10px] text-gray-400">Direct</span>
            </button>

            {/* Share GitHub Releases Link */}
            <button
              onClick={handleShareLink}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-darkText dark:text-gray-200 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <ExternalLink className="w-4 h-4 text-teal" />
                <span>Share GitHub Download Link</span>
              </div>
              <span className="text-[10px] text-gray-400">Web</span>
            </button>

            {/* Copy Link */}
            <button
              onClick={handleCopyLink}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark hover:border-teal text-darkText dark:text-gray-200 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                {copied ? <Check className="w-4 h-4 text-totalGreen" /> : <Copy className="w-4 h-4 text-gray-500" />}
                <span>{copied ? 'Link Copied!' : 'Copy Release Link'}</span>
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark">
          <button
            onClick={onClose}
            className="w-full py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-darkText dark:hover:text-white text-center"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
