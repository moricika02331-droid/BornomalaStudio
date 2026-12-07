import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  DatabaseBackup,
  Home,
  Keyboard,
  LayoutGrid,
  Menu,
  Mic,
  Moon,
  Palette,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { AppearanceView } from './components/AppearanceView';
import { BackupRestoreView } from './components/BackupRestoreView';
import { ClipboardManagerView } from './components/ClipboardManagerView';
import { DashboardView } from './components/DashboardView';
import { InteractiveKeyboardPreview } from './components/InteractiveKeyboardPreview';
import { KeyboardSelectionView } from './components/KeyboardSelectionView';
import { KeyMappingRulesView } from './components/KeyMappingRulesView';
import { LayoutDesignerView } from './components/LayoutDesignerView';
import { SoundAnimationView } from './components/SoundAnimationView';
import { ThemeManagerView } from './components/ThemeManagerView';
import { VoiceSettingsView } from './components/VoiceSettingsView';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_APPEARANCE_LIGHT,
  DEFAULT_CLIPBOARD,
  DEFAULT_CONDITIONAL_RULES,
  DEFAULT_FONTS,
  DEFAULT_LAYOUTS,
  DEFAULT_PHONETIC_RULES,
  DEFAULT_SOUND_SETTINGS,
  DEFAULT_THEMES,
  DEFAULT_TOOLBAR_BUTTONS,
  DEFAULT_VOICE_SETTINGS,
} from './data/presets';
import {
  ActiveNavSection,
  AppSettings,
  AutoBackupEntry,
  BackupPayload,
  ClipboardCategory,
  ClipboardItem,
  ConditionalRule,
  CustomFontItem,
  KeyboardAppearance,
  KeyboardLayout,
  KeyboardTheme,
  PhoneticRule,
  SoundAnimationSettings,
  ToolbarButtonConfig,
  VoiceSettings,
} from './types/keyboard';

const STORAGE_KEY = 'bornomala_studio_state_v1';
const SNAPSHOTS_KEY = 'bornomala_studio_snapshots_v1';

interface PersistedState {
  activeLayoutId: string;
  layouts: KeyboardLayout[];
  themes: KeyboardTheme[];
  phoneticRules: PhoneticRule[];
  conditionalRules: ConditionalRule[];
  soundSettings: SoundAnimationSettings;
  clipboard: ClipboardItem[];
  fonts: CustomFontItem[];
  voiceSettings: VoiceSettings;
  toolbarButtons: ToolbarButtonConfig[];
  appSettings: AppSettings;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.layouts && parsed.layouts.length > 0 && parsed.themes && parsed.themes.length > 0) {
        return {
          activeLayoutId: parsed.activeLayoutId || parsed.layouts[0].id,
          layouts: parsed.layouts,
          themes: parsed.themes,
          phoneticRules: parsed.phoneticRules || DEFAULT_PHONETIC_RULES,
          conditionalRules: parsed.conditionalRules || DEFAULT_CONDITIONAL_RULES,
          soundSettings: parsed.soundSettings || DEFAULT_SOUND_SETTINGS,
          clipboard: parsed.clipboard || DEFAULT_CLIPBOARD,
          fonts: parsed.fonts || DEFAULT_FONTS,
          voiceSettings: parsed.voiceSettings || DEFAULT_VOICE_SETTINGS,
          toolbarButtons: parsed.toolbarButtons || DEFAULT_TOOLBAR_BUTTONS,
          appSettings: parsed.appSettings || DEFAULT_APP_SETTINGS,
        };
      }
    }
  } catch {
    // Fall back to defaults
  }

  return {
    activeLayoutId: DEFAULT_LAYOUTS[0].id,
    layouts: DEFAULT_LAYOUTS,
    themes: DEFAULT_THEMES,
    phoneticRules: DEFAULT_PHONETIC_RULES,
    conditionalRules: DEFAULT_CONDITIONAL_RULES,
    soundSettings: DEFAULT_SOUND_SETTINGS,
    clipboard: DEFAULT_CLIPBOARD,
    fonts: DEFAULT_FONTS,
    voiceSettings: DEFAULT_VOICE_SETTINGS,
    toolbarButtons: DEFAULT_TOOLBAR_BUTTONS,
    appSettings: DEFAULT_APP_SETTINGS,
  };
}

function loadInitialSnapshots(): AutoBackupEntry[] {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    if (raw) return JSON.parse(raw) as AutoBackupEntry[];
  } catch {
    // ignore
  }
  return [];
}

const NAV_ITEMS: Array<{
  id: ActiveNavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'designer', label: 'Layout Designer', icon: LayoutGrid },
  { id: 'mapping', label: 'Key Mapping & Avro', icon: Sliders },
  { id: 'appearance', label: 'Appearance & Fonts', icon: Palette },
  { id: 'sound', label: 'Sound & Animations', icon: Volume2 },
  { id: 'themes', label: 'Theme Profiles', icon: Sparkles },
  { id: 'clipboard', label: 'Clipboard Manager', icon: ClipboardList },
  { id: 'voice', label: 'Voice Typing', icon: Mic },
  { id: 'selection', label: 'Keyboard & Android', icon: Smartphone },
  { id: 'backup', label: 'Backup & Restore', icon: DatabaseBackup },
];

export default function App() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [autoBackups, setAutoBackups] = useState<AutoBackupEntry[]>(loadInitialSnapshots);
  const [activeNav, setActiveNav] = useState<ActiveNavSection>('dashboard');
  const [showLiveBench, setShowLiveBench] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync dark mode on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.appSettings.appDarkMode);
  }, [state.appSettings.appDarkMode]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(autoBackups));
    } catch {
      // Ignore
    }
  }, [autoBackups]);

  const activeLayout = useMemo(
    () => state.layouts.find((l) => l.id === state.activeLayoutId) || state.layouts[0],
    [state.layouts, state.activeLayoutId]
  );

  const activeTheme = useMemo(
    () => state.themes.find((t) => t.id === activeLayout.themeId) || state.themes[0],
    [state.themes, activeLayout.themeId]
  );

  const resolvedAppearance: KeyboardAppearance = useMemo(
    () => ({
      ...DEFAULT_APPEARANCE_LIGHT,
      ...activeTheme.appearance,
      ...(activeLayout.appearanceOverrides || {}),
    }),
    [activeTheme.appearance, activeLayout.appearanceOverrides]
  );

  const currentPayload: BackupPayload = useMemo(
    () => ({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      ...state,
    }),
    [state]
  );

  const updateLayout = (updated: KeyboardLayout) => {
    setState((prev) => ({
      ...prev,
      layouts: prev.layouts.map((l) => (l.id === updated.id ? updated : l)),
    }));
  };

  const createLayout = (layout: KeyboardLayout) => {
    setState((prev) => ({
      ...prev,
      layouts: [...prev.layouts, layout],
      activeLayoutId: layout.id,
    }));
  };

  const deleteLayout = (id: string) => {
    setState((prev) => {
      if (prev.layouts.length <= 1) return prev;
      const remaining = prev.layouts.filter((l) => l.id !== id);
      return {
        ...prev,
        layouts: remaining,
        activeLayoutId:
          prev.activeLayoutId === id ? remaining[0].id : prev.activeLayoutId,
      };
    });
  };

  const updateLayoutAppearance = (patch: Partial<KeyboardAppearance>) => {
    updateLayout({
      ...activeLayout,
      appearanceOverrides: {
        ...(activeLayout.appearanceOverrides || {}),
        ...patch,
      },
    });
  };

  const applyThemeToLayout = (themeId: string) => {
    updateLayout({
      ...activeLayout,
      themeId,
      appearanceOverrides: undefined,
    });
  };

  const addClipboardItem = (
    text: string,
    title?: string,
    category: ClipboardCategory = 'General'
  ) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => {
      const existing = prev.clipboard.find((c) => c.text === trimmed);
      if (existing) {
        return {
          ...prev,
          clipboard: prev.clipboard.map((c) =>
            c.id === existing.id ? { ...c, usageCount: c.usageCount + 1 } : c
          ),
        };
      }
      const nextItem: ClipboardItem = {
        id: `clip-${Date.now()}`,
        text: trimmed,
        title: title || trimmed.slice(0, 28),
        category,
        pinned: false,
        createdAt: Date.now(),
        usageCount: 1,
      };
      return {
        ...prev,
        clipboard: [nextItem, ...prev.clipboard].slice(0, 60),
      };
    });
  };

  const createSnapshot = (label = 'Manual Snapshot') => {
    const entry: AutoBackupEntry = {
      id: `snap-${Date.now()}`,
      createdAt: Date.now(),
      label,
      payloadJson: JSON.stringify(currentPayload),
    };
    setAutoBackups((prev) => [entry, ...prev].slice(0, 12));
  };

  // Automatic local backup every 3 minutes when enabled
  useEffect(() => {
    if (!state.appSettings.autoBackupEnabled) return;
    const timer = window.setInterval(() => {
      const entry: AutoBackupEntry = {
        id: `auto-${Date.now()}`,
        createdAt: Date.now(),
        label: 'Auto Backup',
        payloadJson: JSON.stringify({
          schemaVersion: 1,
          exportedAt: new Date().toISOString(),
          ...state,
        }),
      };
      setAutoBackups((prev) => [entry, ...prev].slice(0, 12));
    }, 180000);
    return () => clearInterval(timer);
  }, [state]);

  const restorePayload = (payload: BackupPayload) => {
    setState({
      activeLayoutId: payload.activeLayoutId || payload.layouts[0].id,
      layouts: payload.layouts,
      themes: payload.themes,
      phoneticRules: payload.phoneticRules || DEFAULT_PHONETIC_RULES,
      conditionalRules: payload.conditionalRules || DEFAULT_CONDITIONAL_RULES,
      soundSettings: payload.soundSettings || DEFAULT_SOUND_SETTINGS,
      clipboard: payload.clipboard || DEFAULT_CLIPBOARD,
      fonts: payload.fonts || DEFAULT_FONTS,
      voiceSettings: payload.voiceSettings || DEFAULT_VOICE_SETTINGS,
      toolbarButtons: payload.toolbarButtons || DEFAULT_TOOLBAR_BUTTONS,
      appSettings: payload.appSettings || DEFAULT_APP_SETTINGS,
    });
  };

  const factoryReset = () => {
    setState({
      activeLayoutId: DEFAULT_LAYOUTS[0].id,
      layouts: DEFAULT_LAYOUTS,
      themes: DEFAULT_THEMES,
      phoneticRules: DEFAULT_PHONETIC_RULES,
      conditionalRules: DEFAULT_CONDITIONAL_RULES,
      soundSettings: DEFAULT_SOUND_SETTINGS,
      clipboard: DEFAULT_CLIPBOARD,
      fonts: DEFAULT_FONTS,
      voiceSettings: DEFAULT_VOICE_SETTINGS,
      toolbarButtons: DEFAULT_TOOLBAR_BUTTONS,
      appSettings: DEFAULT_APP_SETTINGS,
    });
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeNav) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-14 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Bornomala Studio
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                appSettings: {
                  ...prev.appSettings,
                  appDarkMode: !prev.appSettings.appDarkMode,
                },
              }))
            }
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span>{state.appSettings.appDarkMode ? 'Dark Interface' : 'Light Interface'}</span>
            {state.appSettings.appDarkMode ? (
              <Moon className="w-3.5 h-3.5" />
            ) : (
              <Sun className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display font-bold text-base">Bornomala Studio</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium ${
                      active
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-14 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">Bornomala</span>
              <span className="text-slate-400 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowLiveBench((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
            >
              <Keyboard className="w-3.5 h-3.5" />
              {showLiveBench ? 'Hide Test Keyboard' : 'Show Test Keyboard'}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {activeNav === 'dashboard' && (
            <DashboardView
              layouts={state.layouts}
              activeLayout={activeLayout}
              themes={state.themes}
              activeTheme={activeTheme}
              phoneticRuleCount={state.phoneticRules.filter((r) => r.enabled).length}
              clipboardCount={state.clipboard.length}
              appSettings={state.appSettings}
              onSelectLayout={(id) =>
                setState((prev) => ({ ...prev, activeLayoutId: id }))
              }
              onApplyTheme={applyThemeToLayout}
              onNavigate={setActiveNav}
              onToggleImeStatus={(field) =>
                setState((prev) => ({
                  ...prev,
                  appSettings: {
                    ...prev.appSettings,
                    [field]: !prev.appSettings[field],
                  },
                }))
              }
            />
          )}

          {activeNav === 'designer' && (
            <LayoutDesignerView
              layouts={state.layouts}
              activeLayout={activeLayout}
              onSelectLayout={(id) =>
                setState((prev) => ({ ...prev, activeLayoutId: id }))
              }
              onUpdateLayout={updateLayout}
              onCreateLayout={createLayout}
              onDeleteLayout={deleteLayout}
            />
          )}

          {activeNav === 'mapping' && (
            <KeyMappingRulesView
              activeLayout={activeLayout}
              onUpdateLayout={updateLayout}
              phoneticRules={state.phoneticRules}
              onUpdatePhoneticRules={(rules) =>
                setState((prev) => ({ ...prev, phoneticRules: rules }))
              }
              conditionalRules={state.conditionalRules}
              onUpdateConditionalRules={(rules) =>
                setState((prev) => ({ ...prev, conditionalRules: rules }))
              }
              multiTapWindowMs={state.appSettings.multiTapWindowMs}
              onChangeMultiTapWindow={(ms) =>
                setState((prev) => ({
                  ...prev,
                  appSettings: { ...prev.appSettings, multiTapWindowMs: ms },
                }))
              }
            />
          )}

          {activeNav === 'appearance' && (
            <AppearanceView
              activeLayout={activeLayout}
              appearance={resolvedAppearance}
              onUpdateAppearance={updateLayoutAppearance}
              onResetLayoutOverrides={() =>
                updateLayout({ ...activeLayout, appearanceOverrides: undefined })
              }
              fonts={state.fonts}
              onImportFont={(font) =>
                setState((prev) => ({ ...prev, fonts: [...prev.fonts, font] }))
              }
              toolbarButtons={state.toolbarButtons}
              onToggleToolbarButton={(id) =>
                setState((prev) => ({
                  ...prev,
                  toolbarButtons: prev.toolbarButtons.map((b) =>
                    b.id === id ? { ...b, enabled: !b.enabled } : b
                  ),
                }))
              }
            />
          )}

          {activeNav === 'sound' && (
            <SoundAnimationView
              settings={state.soundSettings}
              onUpdateSettings={(patch) =>
                setState((prev) => ({
                  ...prev,
                  soundSettings: { ...prev.soundSettings, ...patch },
                }))
              }
              activeLayout={activeLayout}
            />
          )}

          {activeNav === 'themes' && (
            <ThemeManagerView
              themes={state.themes}
              activeLayout={activeLayout}
              currentAppearance={resolvedAppearance}
              onApplyThemeToLayout={applyThemeToLayout}
              onCreateTheme={(theme) =>
                setState((prev) => ({ ...prev, themes: [theme, ...prev.themes] }))
              }
              onDeleteTheme={(themeId) =>
                setState((prev) => ({
                  ...prev,
                  themes: prev.themes.filter((t) => t.id !== themeId),
                }))
              }
            />
          )}

          {activeNav === 'clipboard' && (
            <ClipboardManagerView
              items={state.clipboard}
              privacyMode={state.appSettings.clipboardPrivacyMode}
              onTogglePrivacyMode={(val) =>
                setState((prev) => ({
                  ...prev,
                  appSettings: { ...prev.appSettings, clipboardPrivacyMode: val },
                }))
              }
              onAddItem={addClipboardItem}
              onUpdateItem={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  clipboard: prev.clipboard.map((c) =>
                    c.id === id ? { ...c, ...patch } : c
                  ),
                }))
              }
              onDeleteItem={(id) =>
                setState((prev) => ({
                  ...prev,
                  clipboard: prev.clipboard.filter((c) => c.id !== id),
                }))
              }
              onClearHistory={(keepPinned) =>
                setState((prev) => ({
                  ...prev,
                  clipboard: keepPinned ? prev.clipboard.filter((c) => c.pinned) : [],
                }))
              }
            />
          )}

          {activeNav === 'voice' && (
            <VoiceSettingsView
              settings={state.voiceSettings}
              onUpdateSettings={(patch) =>
                setState((prev) => ({
                  ...prev,
                  voiceSettings: { ...prev.voiceSettings, ...patch },
                }))
              }
            />
          )}

          {activeNav === 'selection' && (
            <KeyboardSelectionView
              layouts={state.layouts}
              activeLayoutId={activeLayout.id}
              themes={state.themes}
              appSettings={state.appSettings}
              backupPayload={currentPayload}
              onSelectLayout={(id) =>
                setState((prev) => ({ ...prev, activeLayoutId: id }))
              }
              onToggleImeStatus={(field) =>
                setState((prev) => ({
                  ...prev,
                  appSettings: {
                    ...prev.appSettings,
                    [field]: !prev.appSettings[field],
                  },
                }))
              }
            />
          )}

          {activeNav === 'backup' && (
            <BackupRestoreView
              backupPayload={currentPayload}
              autoBackups={autoBackups}
              autoBackupEnabled={state.appSettings.autoBackupEnabled}
              backupLocationLabel={state.appSettings.backupLocationLabel}
              onUpdateBackupSettings={(enabled, location) =>
                setState((prev) => ({
                  ...prev,
                  appSettings: {
                    ...prev.appSettings,
                    autoBackupEnabled: enabled,
                    backupLocationLabel: location,
                  },
                }))
              }
              onCreateSnapshotNow={() => createSnapshot('Manual Backup')}
              onRestorePayload={restorePayload}
              onDeleteSnapshot={(id) =>
                setAutoBackups((prev) => prev.filter((s) => s.id !== id))
              }
              onFactoryReset={factoryReset}
            />
          )}

          {/* Persistent Interactive Live Keyboard Workbench */}
          {showLiveBench && (
            <section className="pt-2">
              <InteractiveKeyboardPreview
                layout={activeLayout}
                layouts={state.layouts}
                onSelectLayout={(id) =>
                  setState((prev) => ({ ...prev, activeLayoutId: id }))
                }
                appearance={resolvedAppearance}
                phoneticRules={state.phoneticRules}
                conditionalRules={state.conditionalRules}
                soundSettings={state.soundSettings}
                clipboard={state.clipboard}
                onUseClipboardItem={(id) =>
                  setState((prev) => ({
                    ...prev,
                    clipboard: prev.clipboard.map((c) =>
                      c.id === id ? { ...c, usageCount: c.usageCount + 1 } : c
                    ),
                  }))
                }
                onAddClipboardItem={(txt) => addClipboardItem(txt)}
                toolbarButtons={state.toolbarButtons}
                voiceSettings={state.voiceSettings}
                multiTapWindowMs={state.appSettings.multiTapWindowMs}
              />
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
