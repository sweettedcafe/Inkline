import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Download,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { CitationStyle, UserPreferences } from '../types';
import { CITATION_STYLE_LABELS } from '../lib/citations';
import { PWAInstallButton } from './PWAInstallButton';

interface PrivacyViewProps {
  user: User | null;
  authLoading: boolean;
  prefs: UserPreferences;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdatePrefs: (partial: Partial<UserPreferences>) => void;
  onExportData: () => void;
  onDeleteAllData: () => Promise<void>;
}

export const PrivacyView: React.FC<PrivacyViewProps> = ({
  user,
  authLoading,
  prefs,
  onSignIn,
  onSignOut,
  onUpdatePrefs,
  onExportData,
  onDeleteAllData,
}) => {
  const [confirmErase, setConfirmErase] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleErase = async () => {
    await onDeleteAllData();
    setConfirmErase(false);
    setStatusMessage('All local and cloud reading records have been erased.');
  };

  return (
    <div className="space-y-8 pb-12 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Account & Data Privacy
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your Google sign-in, reading preferences, app installation, and Philippine Data Privacy Act (RA 10173) controls.
        </p>
      </div>

      {/* Account Sync Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            {user ? user.displayName || 'Signed-in Reader' : 'Cloud Sync with Google'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 truncate">
            {user
              ? `${user.email} · Synced across web and mobile`
              : 'Currently reading as a guest (saved on this device only). Sign in with Google to sync bookmarks, highlights, and collections.'}
          </p>
        </div>

        <div className="shrink-0">
          {user ? (
            <button
              onClick={onSignOut}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          ) : (
            <button
              onClick={onSignIn}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#162C49] transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Continue with Google
            </button>
          )}
        </div>
      </section>

      {/* Reading & Display Preferences */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6 space-y-5">
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
          Preferences & Mobile App
        </h2>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Appearance
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between stone paper light mode and ink dark mode.
              </p>
            </div>
            <button
              onClick={() =>
                onUpdatePrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {prefs.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" /> Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" /> Dark Mode
                </>
              )}
            </button>
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Focus-row reading highlight
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Highlight the active row when hovering on desktop or tapping on mobile.
              </p>
            </div>
            <button
              onClick={() => onUpdatePrefs({ focusRowEnabled: !prefs.focusRowEnabled })}
              aria-pressed={prefs.focusRowEnabled}
              className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                prefs.focusRowEnabled
                  ? 'bg-[#1E3A5F] text-white'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {prefs.focusRowEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Default citation style
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically applied to new highlights to ensure proper attribution.
              </p>
            </div>
            <select
              value={prefs.defaultCitationStyle}
              onChange={(e) =>
                onUpdatePrefs({ defaultCitationStyle: e.target.value as CitationStyle })
              }
              className="min-h-[40px] px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100"
            >
              {(Object.keys(CITATION_STYLE_LABELS) as CitationStyle[]).map((style) => (
                <option key={style} value={style}>
                  {CITATION_STYLE_LABELS[style]}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Install Inkline on your device
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Works offline as a Progressive Web App on Android, iOS, and desktop.
              </p>
            </div>
            <PWAInstallButton />
          </div>
        </div>
      </section>

      {/* Philippine Data Privacy Act (RA 10173) Compliance Center */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6 space-y-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#1E3A5F] dark:text-[#6CA0DC] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
              Philippine Data Privacy Act Compliance (RA 10173)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Inkline follows the principles of <strong>Transparency</strong>,{' '}
              <strong>Legitimate Purpose</strong>, and <strong>Proportionality</strong> under
              Republic Act No. 10173 (Data Privacy Act of 2012) and National Privacy Commission (NPC) guidelines.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300 border-y border-slate-100 dark:border-slate-800 py-5">
          <div className="space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              On-Device PDF Privacy
            </p>
            <p>
              When you upload a PDF book, it is parsed entirely in your browser and saved only in local device storage (IndexedDB). Raw PDF files are never uploaded to third-party servers.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Personal Data Processed
            </p>
            <p>
              Only when you sign in with Google do we store your display name, email, book progress metadata, bookmarks, highlights, side notes, and collections inside your isolated private account.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Proper Attribution & Copyright
            </p>
            <p>
              Pre-loaded books are public-domain works. All exported quotes include author, title, year, and page citations to help readers share passages ethically without plagiarism.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Data Protection Officer & NPC
            </p>
            <p>
              Questions or privacy complaints may be directed to your app DPO contact or the Philippine National Privacy Commission (privacy.gov.ph).
            </p>
          </div>
        </div>

        {/* Consent Toggles */}
        <div className="space-y-3">
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Privacy notice acknowledgment
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                I acknowledge how Inkline stores and protects my reading records under RA 10173.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.privacyConsentAccepted}
              onChange={(e) => onUpdatePrefs({ privacyConsentAccepted: e.target.checked })}
              className="mt-1 w-4 h-4 accent-[#1E3A5F]"
            />
          </label>

          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Optional reading statistics insights
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Right to Object: Disable anytime without losing access to your books or quotes.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.analyticsConsent}
              onChange={(e) => onUpdatePrefs({ analyticsConsent: e.target.checked })}
              className="mt-1 w-4 h-4 accent-[#1E3A5F]"
            />
          </label>
        </div>

        {/* Data Subject Rights Actions: Export & Erasure */}
        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            onClick={onExportData}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export My Data (JSON)
          </button>

          {!confirmErase ? (
            <button
              onClick={() => setConfirmErase(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Erase All My Data
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                onClick={handleErase}
                className="px-4 py-2.5 min-h-[42px] rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
              >
                Confirm Permanent Erase
              </button>
              <button
                onClick={() => setConfirmErase(false)}
                className="px-3 py-2.5 min-h-[42px] text-xs text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {statusMessage && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {statusMessage}
          </p>
        )}
      </section>
    </div>
  );
};
