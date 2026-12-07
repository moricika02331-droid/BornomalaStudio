import React, { useState } from 'react';
import { Check, Download, ExternalLink, Info, Smartphone } from 'lucide-react';
import { AppSettings, BackupPayload, KeyboardLayout, KeyboardTheme } from '../types/keyboard';
import { exportAndroidImeProjectZip } from '../utils/androidExporter';

interface KeyboardSelectionViewProps {
  layouts: KeyboardLayout[];
  activeLayoutId: string;
  themes: KeyboardTheme[];
  appSettings: AppSettings;
  backupPayload: BackupPayload;
  onSelectLayout: (id: string) => void;
  onToggleImeStatus: (field: 'imeEnabledInSystem' | 'imeSelectedAsDefault') => void;
}

export const KeyboardSelectionView: React.FC<KeyboardSelectionViewProps> = ({
  layouts,
  activeLayoutId,
  themes,
  appSettings,
  backupPayload,
  onSelectLayout,
  onToggleImeStatus,
}) => {
  const [previewLayoutId, setPreviewLayoutId] = useState(activeLayoutId);
  const [exporting, setExporting] = useState(false);

  const previewLayout =
    layouts.find((l) => l.id === previewLayoutId) || layouts[0];
  const previewTheme =
    themes.find((t) => t.id === previewLayout.themeId) || themes[0];

  const handleDownloadAndroidProject = async () => {
    setExporting(true);
    try {
      const blob = await exportAndroidImeProjectZip(backupPayload);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'BornomalaAndroidIME.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Keyboard Selection & Pre-Activation Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Installed Keyboard Profiles
            </h3>
            <p className="text-xs text-slate-500">
              Preview any keyboard layout before setting it as your default active keyboard.
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
            {layouts.map((layout) => {
              const isDefault = layout.id === activeLayoutId;
              const isPreviewing = layout.id === previewLayoutId;
              return (
                <div
                  key={layout.id}
                  className={`p-3 flex items-center justify-between gap-3 text-xs ${
                    isPreviewing ? 'bg-slate-50 dark:bg-slate-800/60' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewLayoutId(layout.id)}
                    className="text-left flex-1 min-w-0"
                  >
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {layout.name}
                    </div>
                    <div className="text-slate-500 truncate">
                      {layout.engineType.replace('_', ' ')} · {layout.rowsByMode.bangla.length} rows
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectLayout(layout.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 ${
                      isDefault
                        ? 'bg-teal-700 text-white'
                        : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isDefault && <Check className="w-3 h-3" />}
                    {isDefault ? 'Default' : 'Set Default'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Visual Layout Preview before Selecting */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Preview · {previewLayout.name}
              </h3>
              <p className="text-xs text-slate-500">
                {previewLayout.description} · Theme: {previewTheme.name}
              </p>
            </div>
            {previewLayout.id !== activeLayoutId && (
              <button
                type="button"
                onClick={() => onSelectLayout(previewLayout.id)}
                className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
              >
                Use This Keyboard
              </button>
            )}
          </div>

          <div
            className="rounded-xl p-3 space-y-1.5 border border-slate-200 dark:border-slate-700"
            style={{ backgroundColor: previewTheme.appearance.keyboardBgColor }}
          >
            {previewLayout.rowsByMode.bangla.map((row) => (
              <div key={row.id} className="flex gap-1">
                {row.keys.map((key) => (
                  <div
                    key={key.id}
                    style={{
                      flexGrow: key.widthWeight,
                      flexBasis: 0,
                      backgroundColor:
                        key.bgColor ||
                        (key.isSpecial
                          ? previewTheme.appearance.specialKeyBgColor
                          : previewTheme.appearance.keyBgColor),
                      color:
                        key.textColor ||
                        (key.isSpecial
                          ? previewTheme.appearance.specialKeyTextColor
                          : previewTheme.appearance.keyTextColor),
                      borderRadius: `${previewTheme.appearance.keyCornerRadius}px`,
                    }}
                    className="h-9 flex items-center justify-center text-xs font-medium border border-black/10 truncate px-1"
                  >
                    {key.label}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Android IME System Setup & APK Source Export */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Android Input Method Setup Guide
            </h3>
          </div>
          <ol className="space-y-2.5 text-slate-600 dark:text-slate-300 list-decimal list-inside">
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                Enable in System Settings:
              </span>{' '}
              Open Android Settings → System → Languages & Input → On-screen keyboard → Manage on-screen keyboards → Enable <span className="font-medium">Bornomala Bangla Keyboard</span>.
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                Select Input Method:
              </span>{' '}
              Tap any text field, tap the keyboard switcher icon in the navigation bar, and choose <span className="font-medium">Bornomala (bn_BD / en_US)</span>.
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                Grant Permissions:
              </span>{' '}
              Allow Microphone access for Bangla Voice Typing and Vibration for tactile key feedback.
            </li>
          </ol>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onToggleImeStatus('imeEnabledInSystem')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Simulate Step 1 ({appSettings.imeEnabledInSystem ? 'Enabled' : 'Pending'})
            </button>
            <button
              type="button"
              onClick={() => onToggleImeStatus('imeSelectedAsDefault')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Simulate Step 2 ({appSettings.imeSelectedAsDefault ? 'Selected' : 'Pending'})
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Export Android Studio Kotlin IME Project (APK Builder)
            </h3>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 flex items-start gap-2.5 text-slate-600 dark:text-slate-300">
            <Info className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <div>
              This browser sandbox cannot execute Android SDK / Gradle to compile a binary <span className="font-mono">.apk</span> directly. Exporting below packages your exact custom layouts, phonetic rules, multi-tap actions, and themes into a complete Kotlin <span className="font-mono">InputMethodService</span> project with a one-click GitHub Actions <span className="font-mono">assembleDebug</span> workflow to produce your installable <span className="font-mono">app-debug.apk</span>.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownloadAndroidProject}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white font-medium hover:bg-teal-800 disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {exporting ? 'Packaging Kotlin IME...' : 'Download Android IME Project (.zip)'}
            </button>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <ExternalLink className="w-3.5 h-3.5" /> Includes Gradle + GitHub APK workflow
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
