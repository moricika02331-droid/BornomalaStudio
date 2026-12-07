import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import {
  CustomFontItem,
  KeyboardAppearance,
  KeyboardBackgroundType,
  KeyboardLayout,
  KeyShadowDepth,
  ToolbarButtonConfig,
} from '../types/keyboard';

interface AppearanceViewProps {
  activeLayout: KeyboardLayout;
  appearance: KeyboardAppearance;
  onUpdateAppearance: (patch: Partial<KeyboardAppearance>) => void;
  onResetLayoutOverrides: () => void;
  fonts: CustomFontItem[];
  onImportFont: (font: CustomFontItem) => void;
  toolbarButtons: ToolbarButtonConfig[];
  onToggleToolbarButton: (id: string) => void;
}

const ART_WALLPAPERS = [
  {
    name: 'Jamdani Indigo Silk',
    url: '/src/assets/images/bg_jamdani_weave_1796573750694.jpg',
  },
  {
    name: 'Sundarbans Mist',
    url: '/src/assets/images/bg_sundarbans_mist_1796573749090.jpg',
  },
  {
    name: 'Kantanagar Terracotta',
    url: '/src/assets/images/bg_terracotta_relief_1796573749743.jpg',
  },
];

const GRADIENT_PRESETS = [
  'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
  'linear-gradient(135deg, #0f172a 0%, #134e4a 100%)',
  'linear-gradient(125deg, #1e1b4b 0%, #0f766e 50%, #0f172a 100%)',
  'linear-gradient(135deg, #431407 0%, #7c2d12 50%, #1c1917 100%)',
];

export const AppearanceView: React.FC<AppearanceViewProps> = ({
  activeLayout,
  appearance,
  onUpdateAppearance,
  onResetLayoutOverrides,
  fonts,
  onImportFont,
  toolbarButtons,
  onToggleToolbarButton,
}) => {
  const [tab, setTab] = useState<'keys' | 'frame' | 'fonts' | 'toolbar'>('keys');
  const imageUploadRef = useRef<HTMLInputElement | null>(null);
  const videoUploadRef = useRef<HTMLInputElement | null>(null);
  const fontUploadRef = useRef<HTMLInputElement | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateAppearance({
        backgroundType: 'image',
        backgroundImageUrl: String(reader.result),
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdateAppearance({
      backgroundType: 'video',
      backgroundVideoUrl: url,
    });
    e.target.value = '';
  };

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    const familyName = `Imported_${cleanName.replace(/[^a-zA-Z0-9]/g, '_')}`;
    try {
      const buf = await file.arrayBuffer();
      const face = new FontFace(familyName, buf);
      await face.load();
      document.fonts.add(face);
      const newFont: CustomFontItem = {
        id: `font-${Date.now()}`,
        name: cleanName,
        family: `'${familyName}', 'Noto Sans Bengali', sans-serif`,
        sourceType: 'imported',
        previewText: 'আমার সোনার বাংলা — Custom Font Preview 123',
      };
      onImportFont(newFont);
      onUpdateAppearance({ fontFamily: newFont.family });
    } catch {
      // Ignore invalid font files
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
          {(
            [
              ['keys', 'Key Styling'],
              ['frame', 'Background & Frame'],
              ['fonts', 'Font Manager'],
              ['toolbar', 'Editing Toolbar'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-500">Editing appearance for: {activeLayout.name}</span>
          <button
            type="button"
            onClick={onResetLayoutOverrides}
            className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
          >
            Sync with Theme
          </button>
        </div>
      </div>

      {tab === 'keys' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Key Colors & Borders
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 p-2.5">
                <span>Key Background</span>
                <input
                  type="color"
                  value={appearance.keyBgColor}
                  onChange={(e) => onUpdateAppearance({ keyBgColor: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 p-2.5">
                <span>Key Text</span>
                <input
                  type="color"
                  value={appearance.keyTextColor}
                  onChange={(e) => onUpdateAppearance({ keyTextColor: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 p-2.5">
                <span>Special Key Bg</span>
                <input
                  type="color"
                  value={appearance.specialKeyBgColor}
                  onChange={(e) => onUpdateAppearance({ specialKeyBgColor: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 p-2.5">
                <span>Special Key Text</span>
                <input
                  type="color"
                  value={appearance.specialKeyTextColor}
                  onChange={(e) => onUpdateAppearance({ specialKeyTextColor: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 col-span-2">
                <span>Key Border Color</span>
                <input
                  type="color"
                  value={appearance.keyBorderColor}
                  onChange={(e) => onUpdateAppearance({ keyBorderColor: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Shape, 3D Depth & Typography
            </h3>

            <label className="block space-y-1">
              <span className="flex justify-between">
                <span>Corner Radius</span>
                <span className="font-mono tabular-nums">{appearance.keyCornerRadius}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={20}
                value={appearance.keyCornerRadius}
                onChange={(e) => onUpdateAppearance({ keyCornerRadius: Number(e.target.value) })}
                className="w-full accent-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between">
                <span>Border Thickness</span>
                <span className="font-mono tabular-nums">{appearance.keyBorderWidth}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.5}
                value={appearance.keyBorderWidth}
                onChange={(e) => onUpdateAppearance({ keyBorderWidth: Number(e.target.value) })}
                className="w-full accent-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between">
                <span>Key Opacity</span>
                <span className="font-mono tabular-nums">
                  {Math.round(appearance.keyOpacity * 100)}%
                </span>
              </span>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={appearance.keyOpacity}
                onChange={(e) => onUpdateAppearance({ keyOpacity: Number(e.target.value) })}
                className="w-full accent-teal-700"
              />
            </label>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <label className="space-y-1">
                <span>Shadow / 3D</span>
                <select
                  value={appearance.keyShadowDepth}
                  onChange={(e) =>
                    onUpdateAppearance({ keyShadowDepth: e.target.value as KeyShadowDepth })
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5"
                >
                  <option value="none">Flat</option>
                  <option value="subtle">Subtle</option>
                  <option value="3d">3D Keycap</option>
                </select>
              </label>

              <label className="space-y-1">
                <span>Font Size</span>
                <input
                  type="number"
                  min={12}
                  max={24}
                  value={appearance.keyFontSize}
                  onChange={(e) => onUpdateAppearance({ keyFontSize: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1.5 tabular-nums"
                />
              </label>

              <label className="space-y-1">
                <span>Weight</span>
                <select
                  value={appearance.keyFontWeight}
                  onChange={(e) =>
                    onUpdateAppearance({
                      keyFontWeight: Number(e.target.value) as 400 | 500 | 600 | 700,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5"
                >
                  <option value={400}>Regular</option>
                  <option value={500}>Medium</option>
                  <option value={600}>SemiBold</option>
                  <option value={700}>Bold</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      )}

      {tab === 'frame' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Dimensions & Spacing
            </h3>

            <label className="block space-y-1">
              <span className="flex justify-between">
                <span>Keyboard Overall Width</span>
                <span className="font-mono tabular-nums">{appearance.keyboardWidthPercent}%</span>
              </span>
              <input
                type="range"
                min={70}
                max={100}
                value={appearance.keyboardWidthPercent}
                onChange={(e) =>
                  onUpdateAppearance({ keyboardWidthPercent: Number(e.target.value) })
                }
                className="w-full accent-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between">
                <span>Row Height</span>
                <span className="font-mono tabular-nums">{appearance.rowHeightPx}px</span>
              </span>
              <input
                type="range"
                min={36}
                max={64}
                value={appearance.rowHeightPx}
                onChange={(e) => onUpdateAppearance({ rowHeightPx: Number(e.target.value) })}
                className="w-full accent-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between">
                <span>Height Scale</span>
                <span className="font-mono tabular-nums">{appearance.keyboardHeightScale}x</span>
              </span>
              <input
                type="range"
                min={0.8}
                max={1.35}
                step={0.05}
                value={appearance.keyboardHeightScale}
                onChange={(e) =>
                  onUpdateAppearance({ keyboardHeightScale: Number(e.target.value) })
                }
                className="w-full accent-teal-700"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="flex justify-between">
                  <span>Horizontal Gap</span>
                  <span className="font-mono tabular-nums">{appearance.horizontalGap}px</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={appearance.horizontalGap}
                  onChange={(e) => onUpdateAppearance({ horizontalGap: Number(e.target.value) })}
                  className="w-full accent-teal-700"
                />
              </label>
              <label className="block space-y-1">
                <span className="flex justify-between">
                  <span>Vertical Gap</span>
                  <span className="font-mono tabular-nums">{appearance.verticalGap}px</span>
                </span>
                <input
                  type="range"
                  min={2}
                  max={16}
                  value={appearance.verticalGap}
                  onChange={(e) => onUpdateAppearance({ verticalGap: Number(e.target.value) })}
                  className="w-full accent-teal-700"
                />
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Background, Image, Video & Animated Wallpapers
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span>Background Mode</span>
                <select
                  value={appearance.backgroundType}
                  onChange={(e) =>
                    onUpdateAppearance({
                      backgroundType: e.target.value as KeyboardBackgroundType,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5"
                >
                  <option value="solid">Solid Color</option>
                  <option value="gradient">Gradient</option>
                  <option value="glassmorphism">Glassmorphism</option>
                  <option value="image">Custom / Preset Image</option>
                  <option value="video">Custom Video Background</option>
                  <option value="animated_aurora">Live Aurora Wallpaper</option>
                  <option value="animated_wave">Live Wave Backdrop</option>
                  <option value="animated_grid">Geometric Matrix Grid</option>
                </select>
              </label>

              <label className="space-y-1">
                <span>Keyboard Base Color</span>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1">
                  <input
                    type="color"
                    value={appearance.keyboardBgColor}
                    onChange={(e) => onUpdateAppearance({ keyboardBgColor: e.target.value })}
                    className="w-6 h-6 bg-transparent border-0"
                  />
                  <span className="font-mono">{appearance.keyboardBgColor}</span>
                </div>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="flex justify-between">
                <span>Keyboard Overall Transparency</span>
                <span className="font-mono tabular-nums">
                  {Math.round(appearance.keyboardOpacity * 100)}%
                </span>
              </span>
              <input
                type="range"
                min={0.35}
                max={1}
                step={0.05}
                value={appearance.keyboardOpacity}
                onChange={(e) => onUpdateAppearance({ keyboardOpacity: Number(e.target.value) })}
                className="w-full accent-teal-700"
              />
            </label>

            <div>
              <span className="block mb-1.5 text-slate-600 dark:text-slate-300">
                Gradient Presets
              </span>
              <div className="flex gap-2">
                {GRADIENT_PRESETS.map((g, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      onUpdateAppearance({ backgroundType: 'gradient', gradientCss: g })
                    }
                    style={{ background: g }}
                    className="w-10 h-7 rounded-md border border-slate-300 dark:border-slate-700"
                    aria-label={`Gradient preset ${i + 1}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="block mb-1.5 text-slate-600 dark:text-slate-300">
                Artistic Wallpaper Presets & Custom Media
              </span>
              <div className="grid grid-cols-3 gap-2 mb-2">
                {ART_WALLPAPERS.map((wp) => (
                  <button
                    key={wp.name}
                    type="button"
                    onClick={() =>
                      onUpdateAppearance({
                        backgroundType: 'image',
                        backgroundImageUrl: wp.url,
                      })
                    }
                    className="group relative h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700"
                  >
                    <img
                      src={wp.url}
                      alt={wp.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/65 text-white text-[10px] px-1 py-0.5 truncate">
                      {wp.name}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => imageUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload Image
                </button>
                <input
                  ref={imageUploadRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => videoUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload Video (.mp4/.webm)
                </button>
                <input
                  ref={videoUploadRef}
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'fonts' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Font Manager & Custom Font Import
              </h3>
              <p className="text-xs text-slate-500">
                Choose a Bangla/English font pairing or import `.ttf`, `.otf`, or `.woff2` font files directly.
              </p>
            </div>
            <button
              type="button"
              onClick={() => fontUploadRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
            >
              <Upload className="w-3.5 h-3.5" /> Import Font File
            </button>
            <input
              ref={fontUploadRef}
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              onChange={handleFontUpload}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fonts.map((font) => {
              const isActive = appearance.fontFamily === font.family;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => onUpdateAppearance({ fontFamily: font.family })}
                  className={`text-left p-3.5 rounded-xl border transition-colors ${
                    isActive
                      ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {font.name}
                    </span>
                    <span>{font.sourceType === 'imported' ? 'Imported' : 'Built-in'}</span>
                  </div>
                  <p
                    style={{ fontFamily: font.family }}
                    className="text-base text-slate-800 dark:text-slate-200"
                  >
                    {font.previewText}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'toolbar' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Text Editing Toolbar Shortcut Buttons
            </h3>
            <p className="text-xs text-slate-500">
              Toggle which navigation, text selection, clipboard, and punctuation controls appear in the keyboard toolbar.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {toolbarButtons.map((btn) => (
              <label
                key={btn.id}
                className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <input
                  type="checkbox"
                  checked={btn.enabled}
                  onChange={() => onToggleToolbarButton(btn.id)}
                  className="rounded border-slate-300 text-teal-700"
                />
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {btn.label}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
