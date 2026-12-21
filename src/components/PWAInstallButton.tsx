import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const CONFIGURED_APK_URL = (import.meta.env.VITE_ANDROID_APK_URL as string | undefined)?.trim() || '';

export const PWAInstallButton: React.FC<{
  compact?: boolean;
  label?: string;
}> = ({ compact = false, label = 'Install App' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [apkNotice, setApkNotice] = useState('');

  const buildCommand =
    'npm install @capacitor/core @capacitor/cli @capacitor/android && npm run build && npx cap add android && npx cap sync android';

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(buildCommand);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      setApkNotice('Could not copy automatically. Please copy the command from DEPLOYMENT.md.');
    }
  };

  const handleInstantInstall = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) setShowModal(false);
    }
  };

  return (
    <>
      <button
        onClick={() => {
          setApkNotice('');
          setShowModal(true);
        }}
        className={`inline-flex items-center justify-center gap-2 font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
          compact
            ? 'px-3.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            : 'px-4 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>{isInstalled ? 'Get Android APK' : label}</span>
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6 space-y-5 max-h-[90vh] overflow-y-auto text-slate-900 dark:text-slate-100"
          >
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto -mt-2 mb-1" />

            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-semibold">
                  Install Inkline
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Run Inkline as a standalone mobile app on Android, iOS, or desktop.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                aria-label="Close install dialog"
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option 1: Direct Android APK Download */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E1116] p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Android APK Package</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {CONFIGURED_APK_URL
                      ? 'Download the compiled Inkline Android installer (.apk) directly to your phone.'
                      : 'A compiled .apk binary is not bundled in this web preview yet. Generate a real signed APK in minutes using the included GitHub Actions workflow or PWABuilder.'}
                  </p>
                </div>
              </div>

              {CONFIGURED_APK_URL ? (
                <a
                  href={CONFIGURED_APK_URL}
                  download="inkline-android.apk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#13294B] text-white text-sm font-medium hover:bg-[#0D1E38] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Android APK
                </a>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`https://www.pwabuilder.com/?url=${encodeURIComponent(
                        typeof window !== 'undefined' ? window.location.origin : '',
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[160px] min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#13294B] text-white text-xs font-medium hover:bg-[#0D1E38] transition-colors"
                    >
                      Generate APK (PWABuilder)
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={handleCopyCommand}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                    >
                      {copiedCmd ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Capacitor Cmd
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    Tip: Push this repo to GitHub and run the included{' '}
                    <span className="font-mono-tabular">Build Inkline Android APK</span> workflow
                    to download a real <span className="font-mono-tabular">app-debug.apk</span>.
                    Once hosted, set <span className="font-mono-tabular">VITE_ANDROID_APK_URL</span>{' '}
                    in Vercel to enable one-tap downloads right here.
                  </p>
                </div>
              )}

              {apkNotice && (
                <p className="text-xs text-amber-700 dark:text-amber-300">{apkNotice}</p>
              )}
            </div>

            {/* Option 2: Instant PWA Install (Android / Desktop Chrome) */}
            {!isInstalled && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <p className="text-sm font-semibold">
                  {isIOS ? 'Install on iPhone or iPad (Safari)' : 'Instant App Install (No APK Needed)'}
                </p>

                {isIOS ? (
                  <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside">
                    <li>Tap the <strong>Share</strong> button in the Safari toolbar.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> to launch Inkline full-screen.</li>
                  </ol>
                ) : isInstallable ? (
                  <>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Install directly to your phone or desktop home screen with offline reading.
                    </p>
                    <button
                      onClick={handleInstantInstall}
                      className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Smartphone className="w-4 h-4" />
                      Install Now on This Device
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Open your browser menu (<strong>⋮</strong> in Chrome/Edge on Android) and tap{' '}
                    <strong>Install app</strong> or <strong>Add to Home screen</strong> to install Inkline offline immediately.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode · Reading cached library</span>
    </div>
  );
};
