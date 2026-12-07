import React, { useMemo, useRef, useState } from 'react';
import { Mic, MicOff, ShieldCheck } from 'lucide-react';
import { VoiceSettings } from '../types/keyboard';

interface VoiceSettingsViewProps {
  settings: VoiceSettings;
  onUpdateSettings: (patch: Partial<VoiceSettings>) => void;
}

export const VoiceSettingsView: React.FC<VoiceSettingsViewProps> = ({
  settings,
  onUpdateSettings,
}) => {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('আমি বাংলায় ভয়েস টাইপিং পরীক্ষা করছি।');
  const [interim, setInterim] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const isSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    if (!isSupported) {
      setStatusMessage(
        'Offline / browser Web Speech API is unavailable here. On Android devices, Bornomala uses Android SpeechRecognizer (bn-BD / en-US). You can edit the transcript manually below.'
      );
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => Record<string, unknown>;
      webkitSpeechRecognition?: new () => Record<string, unknown>;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    try {
      const rec = new Ctor() as {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (ev: {
          resultIndex: number;
          results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
        }) => void;
        onerror: (ev: { error: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      rec.lang = settings.defaultLanguage;
      rec.continuous = settings.continuous;
      rec.interimResults = true;
      setStatusMessage(null);

      rec.onresult = (ev) => {
        let inter = '';
        let fin = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const piece = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) fin += piece;
          else inter += piece;
        }
        setInterim(inter);
        if (fin) {
          let cleaned = fin.trim();
          if (
            settings.autoPunctuation &&
            settings.defaultLanguage === 'bn-BD' &&
            !/[।?!]$/.test(cleaned)
          ) {
            cleaned += '।';
          }
          setTranscript((prev) => (prev ? `${prev} ${cleaned}` : cleaned));
          setInterim('');
        }
      };

      rec.onerror = (ev) => {
        setListening(false);
        setStatusMessage(`Microphone notice: ${ev.error}. Edit text directly or retry.`);
      };
      rec.onend = () => setListening(false);

      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setStatusMessage('Unable to access microphone.');
      setListening(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Bangla & English Voice Typing Settings
          </h3>
          <p className="text-slate-500">
            Configure speech recognition language, punctuation rules, and microphone privacy.
          </p>
        </div>

        <label className="block space-y-1">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Primary Recognition Language
          </span>
          <select
            value={settings.defaultLanguage}
            onChange={(e) =>
              onUpdateSettings({ defaultLanguage: e.target.value as 'bn-BD' | 'en-US' })
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
          >
            <option value="bn-BD">Bengali — Bangladesh (bn-BD)</option>
            <option value="en-US">English — United States (en-US)</option>
          </select>
        </label>

        <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
          <div>
            <div className="font-medium text-slate-900 dark:text-slate-100">
              Continuous Dictation
            </div>
            <div className="text-slate-500">
              Keep listening across pauses until stopped manually.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.continuous}
            onChange={(e) => onUpdateSettings({ continuous: e.target.checked })}
            className="rounded border-slate-300 text-teal-700"
          />
        </label>

        <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
          <div>
            <div className="font-medium text-slate-900 dark:text-slate-100">
              Automatic Bangla Punctuation (।)
            </div>
            <div className="text-slate-500">
              Appends দাঁড়ি (।) at sentence endings when speaking Bengali.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoPunctuation}
            onChange={(e) => onUpdateSettings({ autoPunctuation: e.target.checked })}
            className="rounded border-slate-300 text-teal-700"
          />
        </label>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
          <div className="text-slate-600 dark:text-slate-300">
            Microphone is only active when you explicitly press Start Dictation. Bornomala never records background audio or uploads voice clips to custom servers.
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Live Voice Dictation Workbench
            </h3>
            <p className="text-slate-500">
              Engine availability: {isSupported ? 'Web Speech API Ready' : 'Fallback Mode'}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleMic}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-medium text-white ${
              listening ? 'bg-rose-600' : 'bg-teal-700 hover:bg-teal-800'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {listening ? 'Stop Dictation' : 'Start Dictation'}
          </button>
        </div>

        {interim && (
          <div className="rounded-lg bg-teal-50 dark:bg-teal-950/40 px-3 py-2 text-teal-800 dark:text-teal-200">
            Listening: {interim}
          </div>
        )}

        {statusMessage && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3 py-2 text-amber-800 dark:text-amber-200">
            {statusMessage}
          </div>
        )}

        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={6}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600"
          placeholder="Spoken Bangla or English text appears here for quick review and correction..."
        />
      </div>
    </div>
  );
};
