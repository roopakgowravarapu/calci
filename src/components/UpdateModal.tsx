import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  Download,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  Loader2,
  Settings2,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import {
  checkForAppUpdate,
  downloadAndInstallAppUpdate,
  formatBytes,
  getCurrentAppVersion,
  getUpdateRepo,
  setUpdateRepo,
  UpdateCheckResult,
} from '../utils/appUpdater';

interface UpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

type UpdateState = 'checking' | 'up-to-date' | 'available' | 'downloading' | 'error';

export const UpdateModal: React.FC<UpdateModalProps> = ({ isOpen, onClose, onShowToast }) => {
  const [state, setState] = useState<UpdateState>('checking');
  const [currentVersion, setCurrentVersion] = useState<string>('1.0');
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [showRepoConfig, setShowRepoConfig] = useState<boolean>(false);
  const [repoInput, setRepoInput] = useState<string>(() => getUpdateRepo());

  const runCheck = async () => {
    setState('checking');
    setErrorMsg(null);
    setProgress(0);

    try {
      const installed = await getCurrentAppVersion();
      setCurrentVersion(installed.versionName);

      const res = await checkForAppUpdate();
      setResult(res);
      setState(res.updateAvailable ? 'available' : 'up-to-date');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not check for updates. Check your internet connection.');
      setState('error');
    }
  };

  useEffect(() => {
    if (isOpen) {
      setRepoInput(getUpdateRepo());
      setShowRepoConfig(false);
      runCheck();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isNative = Capacitor.isNativePlatform();

  const handleInstallUpdate = async () => {
    if (!result?.downloadUrl) {
      window.open(result?.releasePageUrl || `https://github.com/${getUpdateRepo()}/releases/latest`, '_blank');
      return;
    }

    setState('downloading');
    setProgress(0);
    setErrorMsg(null);

    try {
      await downloadAndInstallAppUpdate(result.downloadUrl, (evt) => {
        setProgress(evt.progress);
      });
      if (isNative) {
        onShowToast('info', 'Opening Android package installer...');
        onClose();
      } else {
        onShowToast('success', 'Downloading latest APK...');
        setState('available');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to download or launch installer.');
      setState('error');
    }
  };

  const handleSaveRepo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim().includes('/')) {
      onShowToast('error', 'Enter repo as owner/name (e.g. roopa/SumNote)');
      return;
    }
    setUpdateRepo(repoInput);
    setShowRepoConfig(false);
    runCheck();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-sm bg-white dark:bg-navy rounded-xl shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-lightGray dark:border-navy-light">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-teal-subtle dark:bg-teal-subtleDark text-teal flex items-center justify-center">
              <RefreshCw className={`w-4 h-4 ${state === 'checking' ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <h2 id="update-modal-title" className="text-sm font-bold text-navy dark:text-white">
                App Updates
              </h2>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                Installed: v{currentVersion}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowRepoConfig((v) => !v)}
              className="p-1.5 text-gray-400 hover:text-teal rounded"
              title="Configure Update Source"
              aria-label="Configure Update Source"
            >
              <Settings2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional GitHub Repo Configuration */}
        {showRepoConfig && (
          <form
            onSubmit={handleSaveRepo}
            className="px-4 py-3 bg-warmWhite dark:bg-navy-dark border-b border-lightGray dark:border-navy-light space-y-2"
          >
            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              GitHub Repository (owner/repo)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="roopakgowravarapu/calci"
                className="flex-1 px-2.5 py-1.5 text-xs rounded border border-lightGray-border dark:border-navy-light bg-white dark:bg-navy text-darkText dark:text-white focus:outline-none focus:border-teal"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-teal text-white text-xs font-bold hover:bg-teal-dark"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {/* Body */}
        <div className="p-5 space-y-4">
          {state === 'checking' && (
            <div className="py-6 flex flex-col items-center text-center gap-2.5">
              <Loader2 className="w-7 h-7 animate-spin text-teal" />
              <p className="text-xs font-semibold text-navy dark:text-white">
                Checking for updates...
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Source: {getUpdateRepo()}
              </p>
            </div>
          )}

          {state === 'up-to-date' && result && (
            <div className="py-4 flex flex-col items-center text-center gap-2">
              <div className="w-11 h-11 rounded-full bg-mint dark:bg-mint-dark text-totalGreen flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-navy dark:text-white">
                You are on the latest version
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                SumNote v{result.currentVersion} is up to date.
              </p>
              <button
                onClick={runCheck}
                className="mt-2 px-3.5 py-1.5 rounded border border-lightGray-border dark:border-navy-light text-xs font-semibold text-teal hover:border-teal"
              >
                Check Again
              </button>
            </div>
          )}

          {state === 'available' && result && (
            <div className="space-y-3.5">
              <div className="p-3 rounded-lg bg-teal-subtle/40 dark:bg-teal-subtleDark/40 border border-teal/25">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-navy dark:text-white">
                    {result.releaseName}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-totalGreen dark:text-emerald-400">
                    v{result.latestVersion}
                  </span>
                </div>
                {result.assetSizeBytes && (
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">
                    APK Size: {formatBytes(result.assetSizeBytes)}
                  </p>
                )}
              </div>

              {result.releaseNotes && (
                <div className="max-h-32 overflow-y-auto p-2.5 rounded bg-warmWhite dark:bg-navy-dark border border-lightGray dark:border-navy-light text-[11px] text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {result.releaseNotes}
                </div>
              )}

              <button
                onClick={handleInstallUpdate}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal hover:bg-teal-dark active:scale-[0.98] text-white text-xs font-bold transition-all shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>{result.downloadUrl ? 'Download & Install Update' : 'Open Release Page'}</span>
              </button>
            </div>
          )}

          {state === 'downloading' && (
            <div className="py-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-navy dark:text-white">
                <span>Downloading APK...</span>
                <span className="font-mono text-teal">{progress}%</span>
              </div>
              <div className="w-full h-2.5 bg-lightGray dark:bg-navy-dark rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal transition-all duration-200"
                  style={{ width: `${Math.max(progress, 4)}%` }}
                />
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 text-center">
                Please wait. The Android installer will open automatically once finished.
              </p>
            </div>
          )}

          {state === 'error' && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-actionRed shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">
                  {errorMsg}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={runCheck}
                  className="flex-1 py-2 px-3 rounded-lg bg-teal text-white text-xs font-bold hover:bg-teal-dark"
                >
                  Retry
                </button>
                <a
                  href={`https://github.com/${getUpdateRepo()}/releases/latest`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-lightGray-border dark:border-navy-light text-xs font-semibold text-darkText dark:text-gray-200 hover:border-teal"
                >
                  <span>Releases</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
