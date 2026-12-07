import React from 'react';
import {
  ArrowRight,
  ClipboardList,
  DatabaseBackup,
  Keyboard,
  LayoutGrid,
  Mic,
  Palette,
  Sliders,
  Smartphone,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  ActiveNavSection,
  AppSettings,
  KeyboardLayout,
  KeyboardTheme,
} from '../types/keyboard';

interface DashboardViewProps {
  layouts: KeyboardLayout[];
  activeLayout: KeyboardLayout;
  themes: KeyboardTheme[];
  activeTheme: KeyboardTheme;
  phoneticRuleCount: number;
  clipboardCount: number;
  appSettings: AppSettings;
  onSelectLayout: (id: string) => void;
  onApplyTheme: (themeId: string) => void;
  onNavigate: (section: ActiveNavSection) => void;
  onToggleImeStatus: (field: 'imeEnabledInSystem' | 'imeSelectedAsDefault') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  layouts,
  activeLayout,
  themes,
  activeTheme,
  phoneticRuleCount,
  clipboardCount,
  appSettings,
  onSelectLayout,
  onApplyTheme,
  onNavigate,
  onToggleImeStatus,
}) => {
  const shortcuts: Array<{
    id: ActiveNavSection;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'designer',
      title: 'Layout Designer',
      desc: 'Drag-and-drop keys, resize dimensions, and set per-key colors.',
      icon: LayoutGrid,
    },
    {
      id: 'mapping',
      title: 'Key Mapping & Avro Engine',
      desc: 'Multi-tap actions, phonetic rules, কার/ফলা, and shortcuts.',
      icon: Sliders,
    },
    {
      id: 'appearance',
      title: 'Appearance & Fonts',
      desc: 'Wallpapers, video backgrounds, glassmorphism, and custom fonts.',
      icon: Palette,
    },
    {
      id: 'sound',
      title: 'Sound & Animations',
      desc: 'Upload custom audio, tune vibration, and pick key press FX.',
      icon: Volume2,
    },
    {
      id: 'themes',
      title: 'Themes & Profiles',
      desc: 'Switch themes, preview palettes, and share theme JSON packs.',
      icon: Sparkles,
    },
    {
      id: 'clipboard',
      title: 'Clipboard Manager',
      desc: 'Pinned Bangla phrases, search history, and privacy masking.',
      icon: ClipboardList,
    },
    {
      id: 'voice',
      title: 'Voice Typing',
      desc: 'Bengali (bn-BD) and English speech-to-text configuration.',
      icon: Mic,
    },
    {
      id: 'selection',
      title: 'Android IME & Export',
      desc: 'Preview keyboards, enable IME, and export Kotlin APK source.',
      icon: Smartphone,
    },
    {
      id: 'backup',
      title: 'Backup & Restore',
      desc: 'Auto-backups, full JSON export/import, and recovery tools.',
      icon: DatabaseBackup,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Status & Quick Selector Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Keyboard Activation & Active Profile
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Current selected keyboard: <span className="font-medium text-slate-800 dark:text-slate-200">{activeLayout.name}</span> · Theme: <span className="font-medium text-slate-800 dark:text-slate-200">{activeTheme.name}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('selection')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
            >
              <Keyboard className="w-3.5 h-3.5" /> Configure Android IME
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2.5 cursor-pointer">
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  System Input Method
                </div>
                <div className="text-slate-500">
                  {appSettings.imeEnabledInSystem ? 'Enabled in Android IME list' : 'Disabled'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={appSettings.imeEnabledInSystem}
                onChange={() => onToggleImeStatus('imeEnabledInSystem')}
                className="rounded border-slate-300 text-teal-700"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2.5 cursor-pointer">
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Default Active Keyboard
                </div>
                <div className="text-slate-500">
                  {appSettings.imeSelectedAsDefault ? 'Bornomala Active' : 'Another IME Active'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={appSettings.imeSelectedAsDefault}
                onChange={() => onToggleImeStatus('imeSelectedAsDefault')}
                className="rounded border-slate-300 text-teal-700"
              />
            </label>
          </div>
        </div>

        {/* Quick Layout & Theme Selectors */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Quick Switchers
          </h3>
          <label className="block space-y-1">
            <span className="text-slate-600 dark:text-slate-300">Keyboard Layout Selector</span>
            <select
              value={activeLayout.id}
              onChange={(e) => onSelectLayout(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              {layouts.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-slate-600 dark:text-slate-300">Theme Selector</span>
            <select
              value={activeTheme.id}
              onChange={(e) => onApplyTheme(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              {themes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Custom & Preset Layouts</div>
          <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {layouts.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Active Phonetic Rules</div>
          <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {phoneticRuleCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Saved Themes</div>
          <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {themes.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Clipboard Snippets</div>
          <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {clipboardCount}
          </div>
        </div>
      </div>

      {/* Quick Customization Shortcuts */}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Studio Modules
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-teal-600 transition-colors flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Icon className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
