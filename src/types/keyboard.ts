export type KeyboardMode = 'bangla' | 'english' | 'numbers' | 'symbols' | 'emoji';

export type KeyActionType =
  | 'char'
  | 'backspace'
  | 'forward_delete'
  | 'enter'
  | 'space'
  | 'shift'
  | 'switch_mode'
  | 'switch_layout'
  | 'emoji_toggle'
  | 'clipboard_toggle'
  | 'voice_toggle'
  | 'cursor_left'
  | 'cursor_right'
  | 'cursor_up'
  | 'cursor_down'
  | 'select_all'
  | 'copy'
  | 'cut'
  | 'paste'
  | 'undo'
  | 'redo'
  | 'command';

export interface KeyDefinition {
  id: string;
  label: string;
  secondaryLabel?: string;
  shiftLabel?: string;
  shiftOutput?: string;
  output: string;
  doubleTapOutput?: string;
  tripleTapOutput?: string;
  longPressOutput?: string;
  longPressAlternatives?: string[];
  actionType: KeyActionType;
  widthWeight: number;
  heightPx?: number;
  offsetX?: number;
  offsetY?: number;
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
  soundId?: string;
  isSpecial?: boolean;
}

export interface KeyboardRow {
  id: string;
  heightPx?: number;
  keys: KeyDefinition[];
}

export type LayoutEngineType = 'avro_phonetic' | 'probhat' | 'traditional' | 'custom';

export interface KeyboardLayout {
  id: string;
  name: string;
  description: string;
  engineType: LayoutEngineType;
  isBuiltIn?: boolean;
  showNumberRow: boolean;
  themeId: string;
  appearanceOverrides?: Partial<KeyboardAppearance>;
  rowsByMode: {
    bangla: KeyboardRow[];
    english: KeyboardRow[];
    numbers: KeyboardRow[];
    symbols: KeyboardRow[];
  };
}

export type PhoneticCategory =
  | 'vowel'
  | 'consonant'
  | 'kar'
  | 'fola'
  | 'juktakshar'
  | 'punctuation'
  | 'shortcut';

export interface PhoneticRule {
  id: string;
  pattern: string;
  output: string;
  karOutput?: string;
  category: PhoneticCategory;
  priority: number;
  enabled: boolean;
  notes?: string;
}

export type ConditionType =
  | 'after_consonant'
  | 'after_vowel'
  | 'word_start'
  | 'after_char';

export interface ConditionalRule {
  id: string;
  name: string;
  triggerKey: string;
  conditionType: ConditionType;
  conditionValue?: string;
  output: string;
  enabled: boolean;
}

export type KeyShadowDepth = 'none' | 'subtle' | '3d';
export type KeyboardBackgroundType =
  | 'solid'
  | 'gradient'
  | 'glassmorphism'
  | 'image'
  | 'video'
  | 'animated_aurora'
  | 'animated_wave'
  | 'animated_grid';

export interface KeyboardAppearance {
  keyBgColor: string;
  keyTextColor: string;
  specialKeyBgColor: string;
  specialKeyTextColor: string;
  keyBorderColor: string;
  keyBorderWidth: number;
  keyCornerRadius: number;
  keyShadowDepth: KeyShadowDepth;
  keyOpacity: number;
  keyFontSize: number;
  keyFontWeight: 400 | 500 | 600 | 700;
  fontFamily: string;
  horizontalGap: number;
  verticalGap: number;
  rowHeightPx: number;
  keyboardWidthPercent: number;
  keyboardHeightScale: number;
  keyboardBgColor: string;
  keyboardOpacity: number;
  backgroundType: KeyboardBackgroundType;
  gradientCss: string;
  backgroundImageUrl?: string;
  backgroundVideoUrl?: string;
  darkMode: 'light' | 'dark';
}

export interface KeyboardTheme {
  id: string;
  name: string;
  author: string;
  isBuiltIn?: boolean;
  appearance: KeyboardAppearance;
}

export type SoundProfile = 'mechanical' | 'soft_pop' | 'typewriter' | 'bamboo' | 'custom';
export type KeyAnimationStyle = 'none' | 'ripple' | 'bounce' | 'scale' | 'glow' | 'arcade';

export interface SoundAnimationSettings {
  soundEnabled: boolean;
  soundProfile: SoundProfile;
  volume: number;
  customSoundDataUrl?: string;
  customSoundName?: string;
  perKeySounds: Record<string, string>;
  vibrationEnabled: boolean;
  vibrationIntensityMs: number;
  animationStyle: KeyAnimationStyle;
  animationSpeedMs: number;
  effectsDisabledForPerformance: boolean;
}

export type ClipboardCategory = 'General' | 'Phrases' | 'Bangla' | 'Work' | 'Code';

export interface ClipboardItem {
  id: string;
  text: string;
  title?: string;
  category: ClipboardCategory;
  pinned: boolean;
  createdAt: number;
  usageCount: number;
}

export interface CustomFontItem {
  id: string;
  name: string;
  family: string;
  sourceType: 'builtin' | 'imported';
  dataUrl?: string;
  previewText: string;
}

export interface VoiceSettings {
  defaultLanguage: 'bn-BD' | 'en-US';
  continuous: boolean;
  autoPunctuation: boolean;
  privacyStrictLocal: boolean;
}

export interface ToolbarButtonConfig {
  id: string;
  label: string;
  action:
    | 'cursor_left'
    | 'cursor_right'
    | 'cursor_up'
    | 'cursor_down'
    | 'home'
    | 'end'
    | 'select_all'
    | 'select_word'
    | 'select_sentence'
    | 'select_prev_word'
    | 'select_next_word'
    | 'copy'
    | 'cut'
    | 'paste'
    | 'undo'
    | 'redo'
    | 'backspace'
    | 'forward_delete'
    | 'newline'
    | 'dari'
    | 'comma'
    | 'question'
    | 'clipboard'
    | 'voice'
    | 'emoji';
  enabled: boolean;
}

export interface AutoBackupEntry {
  id: string;
  createdAt: number;
  label: string;
  payloadJson: string;
}

export interface AppSettings {
  appDarkMode: boolean;
  accentColor: string;
  imeEnabledInSystem: boolean;
  imeSelectedAsDefault: boolean;
  multiTapWindowMs: number;
  clipboardPrivacyMode: boolean;
  autoBackupEnabled: boolean;
  backupLocationLabel: string;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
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

export type ActiveNavSection =
  | 'dashboard'
  | 'designer'
  | 'mapping'
  | 'appearance'
  | 'sound'
  | 'themes'
  | 'clipboard'
  | 'voice'
  | 'selection'
  | 'backup';
