import React, { useRef, useState } from 'react';
import { Check, Copy, Download, Plus, Trash2, Upload } from 'lucide-react';
import { KeyboardAppearance, KeyboardLayout, KeyboardTheme } from '../types/keyboard';

interface ThemeManagerViewProps {
  themes: KeyboardTheme[];
  activeLayout: KeyboardLayout;
  currentAppearance: KeyboardAppearance;
  onApplyThemeToLayout: (themeId: string) => void;
  onCreateTheme: (theme: KeyboardTheme) => void;
  onDeleteTheme: (themeId: string) => void;
}

export const ThemeManagerView: React.FC<ThemeManagerViewProps> = ({
  themes,
  activeLayout,
  currentAppearance,
  onApplyThemeToLayout,
  onCreateTheme,
  onDeleteTheme,
}) => {
  const [newThemeName, setNewThemeName] = useState('');
  const importRef = useRef<HTMLInputElement | null>(null);

  const handleSaveCurrentAsTheme = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newThemeName.trim() || `Custom Theme ${themes.length + 1}`;
    onCreateTheme({
      id: `theme-${Date.now()}`,
      name,
      author: 'User Custom',
      isBuiltIn: false,
      appearance: JSON.parse(JSON.stringify(currentAppearance)),
    });
    setNewThemeName('');
  };

  const handleDuplicate = (theme: KeyboardTheme) => {
    onCreateTheme({
      ...JSON.parse(JSON.stringify(theme)),
      id: `theme-${Date.now()}`,
      name: `${theme.name} Copy`,
      isBuiltIn: false,
    });
  };

  const handleExportTheme = (theme: KeyboardTheme) => {
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${theme.name.toLowerCase().replace(/\s+/g, '-')}-theme.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportTheme = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as KeyboardTheme;
        if (parsed && parsed.appearance) {
          onCreateTheme({
            ...parsed,
            id: `theme-${Date.now()}`,
            isBuiltIn: false,
          });
        }
      } catch {
        // Ignore invalid theme JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Save current & Import */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSaveCurrentAsTheme} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newThemeName}
            onChange={(e) => setNewThemeName(e.target.value)}
            placeholder="New theme name..."
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs w-52"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Save Current Style as Theme
          </button>
        </form>

        <div>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="w-3.5 h-3.5" /> Import Community Theme (.json)
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            onChange={handleImportTheme}
            className="hidden"
          />
        </div>
      </div>

      {/* Themes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {themes.map((theme) => {
          const isApplied = activeLayout.themeId === theme.id;
          const a = theme.appearance;

          return (
            <div
              key={theme.id}
              className={`rounded-xl border bg-white dark:bg-slate-900 overflow-hidden transition-colors ${
                isApplied
                  ? 'border-teal-700 ring-1 ring-teal-700'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Miniature Live Keyboard Preview */}
              <div
                className="relative h-28 p-3 flex flex-col justify-center gap-1.5 overflow-hidden"
                style={{
                  background:
                    a.backgroundType === 'gradient' || a.backgroundType === 'glassmorphism'
                      ? a.gradientCss
                      : a.keyboardBgColor,
                }}
              >
                {a.backgroundType === 'image' && a.backgroundImageUrl && (
                  <>
                    <img
                      src={a.backgroundImageUrl}
                      alt={theme.name}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/45" />
                  </>
                )}
                <div className="relative z-10 flex gap-1">
                  {['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ'].map((ch) => (
                    <div
                      key={ch}
                      style={{
                        backgroundColor: a.keyBgColor,
                        color: a.keyTextColor,
                        borderColor: a.keyBorderColor,
                        borderRadius: `${Math.min(8, a.keyCornerRadius)}px`,
                        opacity: a.keyOpacity,
                      }}
                      className="flex-1 h-7 border text-xs font-medium flex items-center justify-center"
                    >
                      {ch}
                    </div>
                  ))}
                </div>
                <div className="relative z-10 flex gap-1">
                  <div
                    style={{
                      backgroundColor: a.specialKeyBgColor,
                      color: a.specialKeyTextColor,
                      borderRadius: `${Math.min(8, a.keyCornerRadius)}px`,
                    }}
                    className="w-12 h-7 text-[11px] font-medium flex items-center justify-center"
                  >
                    ⇧
                  </div>
                  <div
                    style={{
                      backgroundColor: a.keyBgColor,
                      color: a.keyTextColor,
                      borderRadius: `${Math.min(8, a.keyCornerRadius)}px`,
                      opacity: a.keyOpacity,
                    }}
                    className="flex-1 h-7 text-[11px] flex items-center justify-center"
                  >
                    বাংলা
                  </div>
                  <div
                    style={{
                      backgroundColor: a.specialKeyBgColor,
                      color: a.specialKeyTextColor,
                      borderRadius: `${Math.min(8, a.keyCornerRadius)}px`,
                    }}
                    className="w-12 h-7 text-[11px] font-medium flex items-center justify-center"
                  >
                    ↵
                  </div>
                </div>
              </div>

              <div className="p-3.5 space-y-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {theme.name}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span>{theme.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{a.darkMode} mode</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{a.backgroundType.replace('_', ' ')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onApplyThemeToLayout(theme.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                      isApplied
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                    }`}
                  >
                    {isApplied && <Check className="w-3.5 h-3.5" />}
                    {isApplied ? 'Active on Layout' : 'Apply Theme'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(theme)}
                      aria-label="Duplicate theme"
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportTheme(theme)}
                      aria-label="Export theme"
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    {!theme.isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => onDeleteTheme(theme.id)}
                        aria-label="Delete theme"
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
