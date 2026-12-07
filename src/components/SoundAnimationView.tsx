import React, { useRef, useState } from 'react';
import { Upload, Volume2 } from 'lucide-react';
import {
  KeyAnimationStyle,
  KeyboardLayout,
  SoundAnimationSettings,
  SoundProfile,
} from '../types/keyboard';
import { triggerKeyFeedback } from '../utils/soundEngine';

interface SoundAnimationViewProps {
  settings: SoundAnimationSettings;
  onUpdateSettings: (patch: Partial<SoundAnimationSettings>) => void;
  activeLayout: KeyboardLayout;
}

export const SoundAnimationView: React.FC<SoundAnimationViewProps> = ({
  settings,
  onUpdateSettings,
  activeLayout,
}) => {
  const customSoundRef = useRef<HTMLInputElement | null>(null);
  const perKeySoundRef = useRef<HTMLInputElement | null>(null);
  const [selectedKeyForSound, setSelectedKeyForSound] = useState<string>(
    activeLayout.rowsByMode.bangla[1]?.keys[0]?.id || 'av-a'
  );

  const handleGlobalSoundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateSettings({
        soundProfile: 'custom',
        customSoundDataUrl: String(reader.result),
        customSoundName: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePerKeySoundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedKeyForSound) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateSettings({
        perKeySounds: {
          ...settings.perKeySounds,
          [selectedKeyForSound]: String(reader.result),
        },
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const allKeys = activeLayout.rowsByMode.bangla.flatMap((r) => r.keys);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
      {/* Sound & Haptics */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Key Press Sound & Haptic Feedback
            </h3>
            <p className="text-slate-500">
              Synthesized audio profiles, custom sound uploads, and per-key audio overrides.
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerKeyFeedback(settings, selectedKeyForSound, false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white font-medium hover:bg-teal-800"
          >
            <Volume2 className="w-3.5 h-3.5" /> Test Sound
          </button>
        </div>

        <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
          <span className="font-medium text-slate-800 dark:text-slate-200">
            Enable Key Press Sounds
          </span>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
            className="rounded border-slate-300 text-teal-700"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">Sound Profile</span>
            <select
              value={settings.soundProfile}
              onChange={(e) =>
                onUpdateSettings({ soundProfile: e.target.value as SoundProfile })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2"
            >
              <option value="soft_pop">Soft Pop</option>
              <option value="mechanical">Mechanical Switch</option>
              <option value="typewriter">Classic Typewriter</option>
              <option value="bamboo">Bamboo Click</option>
              <option value="custom">Custom Uploaded Audio</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="flex justify-between font-medium text-slate-700 dark:text-slate-300">
              <span>Volume</span>
              <span className="font-mono tabular-nums">
                {Math.round(settings.volume * 100)}%
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
              className="w-full accent-teal-700 mt-2"
            />
          </label>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 dark:text-slate-300">
              Global Custom Sound ({settings.customSoundName || 'None uploaded'})
            </span>
            <button
              type="button"
              onClick={() => customSoundRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Upload className="w-3.5 h-3.5" /> Upload Audio
            </button>
            <input
              ref={customSoundRef}
              type="file"
              accept="audio/*"
              onChange={handleGlobalSoundUpload}
              className="hidden"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-slate-600 dark:text-slate-300">Per-Key Sound:</span>
              <select
                value={selectedKeyForSound}
                onChange={(e) => setSelectedKeyForSound(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"
              >
                {allKeys.map((k) => (
                  <option key={k.id} value={k.id}>
                    Key: {k.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => perKeySoundRef.current?.click()}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Assign Audio
              </button>
              {settings.perKeySounds[selectedKeyForSound] && (
                <button
                  type="button"
                  onClick={() => {
                    const copy = { ...settings.perKeySounds };
                    delete copy[selectedKeyForSound];
                    onUpdateSettings({ perKeySounds: copy });
                  }}
                  className="text-rose-600 hover:underline"
                >
                  Clear
                </button>
              )}
              <input
                ref={perKeySoundRef}
                type="file"
                accept="audio/*"
                onChange={handlePerKeySoundUpload}
                className="hidden"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              Vibration Feedback (Mobile / Android)
            </span>
            <input
              type="checkbox"
              checked={settings.vibrationEnabled}
              onChange={(e) => onUpdateSettings({ vibrationEnabled: e.target.checked })}
              className="rounded border-slate-300 text-teal-700"
            />
          </label>
          <label className="block space-y-1">
            <span className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Vibration Intensity</span>
              <span className="font-mono tabular-nums">{settings.vibrationIntensityMs}ms</span>
            </span>
            <input
              type="range"
              min={5}
              max={60}
              step={1}
              value={settings.vibrationIntensityMs}
              onChange={(e) =>
                onUpdateSettings({ vibrationIntensityMs: Number(e.target.value) })
              }
              className="w-full accent-teal-700"
            />
          </label>
        </div>
      </div>

      {/* Key Press Animations */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Key Press Animations & Performance
          </h3>
          <p className="text-slate-500">
            GPU-composited animations tuned for zero typing latency.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(
            [
              ['ripple', 'Ripple Wave'],
              ['bounce', 'Spring Bounce'],
              ['scale', 'Tactile Scale'],
              ['glow', 'Teal Glow'],
              ['arcade', 'Arcade Punch'],
              ['none', 'No Animation'],
            ] as [KeyAnimationStyle, string][]
          ).map(([style, label]) => (
            <button
              key={style}
              type="button"
              onClick={() => onUpdateSettings({ animationStyle: style })}
              className={`p-3 rounded-xl border text-left transition-colors ${
                settings.animationStyle === style
                  ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/30 font-semibold text-teal-900 dark:text-teal-200'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="block space-y-1">
          <span className="flex justify-between text-slate-600 dark:text-slate-300">
            <span>Animation Duration</span>
            <span className="font-mono tabular-nums">{settings.animationSpeedMs}ms</span>
          </span>
          <input
            type="range"
            min={80}
            max={350}
            step={10}
            value={settings.animationSpeedMs}
            onChange={(e) => onUpdateSettings({ animationSpeedMs: Number(e.target.value) })}
            className="w-full accent-teal-700"
          />
        </label>

        <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
          <div>
            <div className="font-medium text-slate-900 dark:text-slate-100">
              Disable All Effects for Performance
            </div>
            <div className="text-slate-500">
              Turns off audio, haptics, and animations for ultra-low-latency typing on older devices.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.effectsDisabledForPerformance}
            onChange={(e) =>
              onUpdateSettings({ effectsDisabledForPerformance: e.target.checked })
            }
            className="rounded border-slate-300 text-teal-700"
          />
        </label>
      </div>
    </div>
  );
};
