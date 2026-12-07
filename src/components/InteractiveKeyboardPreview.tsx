import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Copy,
  Mic,
  MicOff,
  Pin,
  Search,
  Smile,
  Volume2,
  X,
} from 'lucide-react';
import { BANGLA_REFERENCE_CHARTS } from '../data/presets';
import {
  ClipboardItem,
  ConditionalRule,
  KeyboardAppearance,
  KeyboardLayout,
  KeyboardMode,
  KeyDefinition,
  PhoneticRule,
  SoundAnimationSettings,
  ToolbarButtonConfig,
  VoiceSettings,
} from '../types/keyboard';
import { convertPhoneticToBangla, evaluateConditionalRules } from '../utils/avroEngine';
import { triggerKeyFeedback } from '../utils/soundEngine';

interface InteractiveKeyboardPreviewProps {
  layout: KeyboardLayout;
  layouts: KeyboardLayout[];
  onSelectLayout: (layoutId: string) => void;
  appearance: KeyboardAppearance;
  phoneticRules: PhoneticRule[];
  conditionalRules: ConditionalRule[];
  soundSettings: SoundAnimationSettings;
  clipboard: ClipboardItem[];
  onUseClipboardItem: (id: string) => void;
  onAddClipboardItem: (text: string) => void;
  toolbarButtons: ToolbarButtonConfig[];
  voiceSettings: VoiceSettings;
  multiTapWindowMs: number;
  selectedKeyId?: string | null;
  onInspectKey?: (key: KeyDefinition) => void;
  compact?: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const InteractiveKeyboardPreview: React.FC<InteractiveKeyboardPreviewProps> = ({
  layout,
  layouts,
  onSelectLayout,
  appearance,
  phoneticRules,
  conditionalRules,
  soundSettings,
  clipboard,
  onUseClipboardItem,
  onAddClipboardItem,
  toolbarButtons,
  voiceSettings,
  multiTapWindowMs,
  selectedKeyId,
  onInspectKey,
  compact = false,
}) => {
  const [text, setText] = useState<string>(
    'আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।\nType phonetically (e.g. ami bangla likhi) or switch layouts below.'
  );
  const [history, setHistory] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [mode, setMode] = useState<KeyboardMode>('bangla');
  const [shiftActive, setShiftActive] = useState(false);
  const [composingRoman, setComposingRoman] = useState('');
  const [drawer, setDrawer] = useState<'none' | 'clipboard' | 'emoji' | 'voice'>('none');
  const [clipSearch, setClipSearch] = useState('');
  const [activeKeyAnim, setActiveKeyAnim] = useState<{ id: string; stamp: number } | null>(null);
  const [tapBadge, setTapBadge] = useState<{ keyId: string; count: number } | null>(null);
  const [longPressKey, setLongPressKey] = useState<KeyDefinition | null>(null);

  // Voice typing states
  const [voiceLang, setVoiceLang] = useState<'bn-BD' | 'en-US'>(voiceSettings.defaultLanguage);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceStatusNote, setVoiceStatusNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastTapRef = useRef<{ keyId: string; time: number; count: number; lastLen: number }>({
    keyId: '',
    time: 0,
    count: 0,
    lastLen: 0,
  });
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    setVoiceLang(voiceSettings.defaultLanguage);
  }, [voiceSettings.defaultLanguage]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const phoneticResult = useMemo(() => {
    if (!composingRoman) return { output: '', traces: [], suggestions: [] };
    return convertPhoneticToBangla(composingRoman, phoneticRules);
  }, [composingRoman, phoneticRules]);

  const commitTextAtCursor = (insertStr: string, replacePreviousChars = 0) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : text.length;
    const end = el ? el.selectionEnd : text.length;
    const safeStart = Math.max(0, start - replacePreviousChars);
    const nextText = text.slice(0, safeStart) + insertStr + text.slice(end);
    setHistory((prev) => [...prev.slice(-30), text]);
    setRedoStack([]);
    setText(nextText);

    const nextCaret = safeStart + insertStr.length;
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const flushComposing = (suffix = '') => {
    if (composingRoman) {
      const converted = phoneticResult.output || composingRoman;
      setComposingRoman('');
      commitTextAtCursor(converted + suffix);
    } else if (suffix) {
      commitTextAtCursor(suffix);
    }
  };

  const handleToolbarAction = (action: ToolbarButtonConfig['action']) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : text.length;
    const end = el ? el.selectionEnd : text.length;

    if (composingRoman && !['copy', 'clipboard', 'voice', 'emoji'].includes(action)) {
      flushComposing();
    }

    switch (action) {
      case 'cursor_left': {
        const pos = Math.max(0, start - 1);
        el?.focus();
        el?.setSelectionRange(pos, pos);
        break;
      }
      case 'cursor_right': {
        const pos = Math.min(text.length, end + 1);
        el?.focus();
        el?.setSelectionRange(pos, pos);
        break;
      }
      case 'cursor_up': {
        const linesBefore = text.slice(0, start).split('\n');
        if (linesBefore.length > 1) {
          const col = linesBefore[linesBefore.length - 1].length;
          const prevLineLen = linesBefore[linesBefore.length - 2].length;
          const prevLineStart =
            text.slice(0, start).lastIndexOf('\n', start - col - 2) + 1;
          const pos = prevLineStart + Math.min(col, prevLineLen);
          el?.focus();
          el?.setSelectionRange(pos, pos);
        }
        break;
      }
      case 'cursor_down': {
        const nextNl = text.indexOf('\n', start);
        if (nextNl !== -1) {
          const lineStart = text.lastIndexOf('\n', start - 1) + 1;
          const col = start - lineStart;
          const afterNl = text.indexOf('\n', nextNl + 1);
          const nextLineLen = (afterNl === -1 ? text.length : afterNl) - (nextNl + 1);
          const pos = nextNl + 1 + Math.min(col, nextLineLen);
          el?.focus();
          el?.setSelectionRange(pos, pos);
        }
        break;
      }
      case 'home': {
        const lineStart = text.lastIndexOf('\n', start - 1) + 1;
        el?.focus();
        el?.setSelectionRange(lineStart, lineStart);
        break;
      }
      case 'end': {
        const nextNl = text.indexOf('\n', start);
        const pos = nextNl === -1 ? text.length : nextNl;
        el?.focus();
        el?.setSelectionRange(pos, pos);
        break;
      }
      case 'select_all':
        el?.focus();
        el?.setSelectionRange(0, text.length);
        break;
      case 'select_word': {
        let s = start;
        let e = end;
        while (s > 0 && !/\s/.test(text[s - 1])) s--;
        while (e < text.length && !/\s/.test(text[e])) e++;
        el?.focus();
        el?.setSelectionRange(s, e);
        break;
      }
      case 'select_sentence': {
        const boundaries = /[।.?!\n]/;
        let s = start;
        let e = end;
        while (s > 0 && !boundaries.test(text[s - 1])) s--;
        while (e < text.length && !boundaries.test(text[e])) e++;
        if (e < text.length && boundaries.test(text[e])) e++;
        el?.focus();
        el?.setSelectionRange(s, e);
        break;
      }
      case 'select_prev_word': {
        let s = start;
        while (s > 0 && /\s/.test(text[s - 1])) s--;
        while (s > 0 && !/\s/.test(text[s - 1])) s--;
        el?.focus();
        el?.setSelectionRange(s, end);
        break;
      }
      case 'select_next_word': {
        let e = end;
        while (e < text.length && /\s/.test(text[e])) e++;
        while (e < text.length && !/\s/.test(text[e])) e++;
        el?.focus();
        el?.setSelectionRange(start, e);
        break;
      }
      case 'copy': {
        const selected = start !== end ? text.slice(start, end) : text;
        if (selected) {
          navigator.clipboard?.writeText(selected).catch(() => {});
          onAddClipboardItem(selected);
        }
        break;
      }
      case 'cut': {
        if (start !== end) {
          const selected = text.slice(start, end);
          navigator.clipboard?.writeText(selected).catch(() => {});
          onAddClipboardItem(selected);
          setHistory((prev) => [...prev.slice(-30), text]);
          setText(text.slice(0, start) + text.slice(end));
          requestAnimationFrame(() => {
            el?.focus();
            el?.setSelectionRange(start, start);
          });
        }
        break;
      }
      case 'paste': {
        if (navigator.clipboard?.readText) {
          navigator.clipboard
            .readText()
            .then((clipText) => {
              if (clipText) commitTextAtCursor(clipText);
            })
            .catch(() => {
              if (clipboard[0]) commitTextAtCursor(clipboard[0].text);
            });
        } else if (clipboard[0]) {
          commitTextAtCursor(clipboard[0].text);
        }
        break;
      }
      case 'undo': {
        if (history.length > 0) {
          const previous = history[history.length - 1];
          setRedoStack((r) => [...r, text]);
          setHistory((h) => h.slice(0, -1));
          setText(previous);
        }
        break;
      }
      case 'redo': {
        if (redoStack.length > 0) {
          const next = redoStack[redoStack.length - 1];
          setHistory((h) => [...h, text]);
          setRedoStack((r) => r.slice(0, -1));
          setText(next);
        }
        break;
      }
      case 'backspace':
        handleBackspace();
        break;
      case 'forward_delete': {
        if (start !== end) {
          commitTextAtCursor('', 0);
        } else if (start < text.length) {
          setHistory((prev) => [...prev.slice(-30), text]);
          setText(text.slice(0, start) + text.slice(start + 1));
          requestAnimationFrame(() => {
            el?.focus();
            el?.setSelectionRange(start, start);
          });
        }
        break;
      }
      case 'newline':
        commitTextAtCursor('\n');
        break;
      case 'dari':
        commitTextAtCursor('।');
        break;
      case 'comma':
        commitTextAtCursor(', ');
        break;
      case 'question':
        commitTextAtCursor('?');
        break;
      case 'clipboard':
        setDrawer((d) => (d === 'clipboard' ? 'none' : 'clipboard'));
        break;
      case 'voice':
        setDrawer((d) => (d === 'voice' ? 'none' : 'voice'));
        break;
      case 'emoji':
        setDrawer((d) => (d === 'emoji' ? 'none' : 'emoji'));
        break;
    }
  };

  const handleBackspace = () => {
    if (composingRoman.length > 0) {
      setComposingRoman((prev) => prev.slice(0, -1));
      return;
    }
    const el = textareaRef.current;
    const start = el ? el.selectionStart : text.length;
    const end = el ? el.selectionEnd : text.length;
    if (start !== end) {
      setHistory((prev) => [...prev.slice(-30), text]);
      setText(text.slice(0, start) + text.slice(end));
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(start, start);
      });
    } else if (start > 0) {
      setHistory((prev) => [...prev.slice(-30), text]);
      setText(text.slice(0, start - 1) + text.slice(start));
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(start - 1, start - 1);
      });
    }
  };

  const handleKeyPress = (key: KeyDefinition) => {
    triggerKeyFeedback(soundSettings, key.id, Boolean(key.isSpecial));
    if (!soundSettings.effectsDisabledForPerformance && soundSettings.animationStyle !== 'none') {
      setActiveKeyAnim({ id: key.id, stamp: Date.now() });
    }
    if (onInspectKey) {
      onInspectKey(key);
    }

    if (key.actionType === 'backspace') {
      handleBackspace();
      return;
    }
    if (key.actionType === 'shift') {
      setShiftActive((s) => !s);
      return;
    }
    if (key.actionType === 'switch_mode') {
      flushComposing();
      const target = (key.output || 'english') as KeyboardMode;
      setMode(target);
      return;
    }
    if (key.actionType === 'enter') {
      flushComposing('\n');
      return;
    }
    if (key.actionType === 'space') {
      flushComposing(' ');
      return;
    }
    if (key.actionType === 'emoji_toggle') {
      setDrawer((d) => (d === 'emoji' ? 'none' : 'emoji'));
      return;
    }
    if (key.actionType === 'clipboard_toggle') {
      setDrawer((d) => (d === 'clipboard' ? 'none' : 'clipboard'));
      return;
    }
    if (key.actionType === 'voice_toggle') {
      setDrawer((d) => (d === 'voice' ? 'none' : 'voice'));
      return;
    }

    // Multi-tap detection (single, double, triple tap)
    const now = Date.now();
    const prev = lastTapRef.current;
    let tapCount = 1;
    if (prev.keyId === key.id && now - prev.time <= multiTapWindowMs) {
      tapCount = Math.min(3, prev.count + 1);
    }

    let rawOutput = shiftActive && key.shiftOutput ? key.shiftOutput : key.output;
    let replaceCount = 0;

    if (tapCount === 2 && key.doubleTapOutput) {
      rawOutput = key.doubleTapOutput;
      replaceCount = prev.lastLen;
      setTapBadge({ keyId: key.id, count: 2 });
      window.setTimeout(() => setTapBadge(null), 500);
    } else if (tapCount === 3 && key.tripleTapOutput) {
      rawOutput = key.tripleTapOutput;
      replaceCount = prev.lastLen;
      setTapBadge({ keyId: key.id, count: 3 });
      window.setTimeout(() => setTapBadge(null), 500);
    }

    // Check conditional key mapping rules
    const el = textareaRef.current;
    const caret = el ? el.selectionStart : text.length;
    const beforeCaret = text.slice(0, caret);
    const conditionalOutput = evaluateConditionalRules(rawOutput, beforeCaret, conditionalRules);
    if (conditionalOutput !== null && tapCount === 1) {
      rawOutput = conditionalOutput;
    }

    lastTapRef.current = {
      keyId: key.id,
      time: now,
      count: tapCount,
      lastLen: rawOutput.length,
    };

    if (shiftActive) {
      setShiftActive(false);
    }

    // Avro phonetic live composition when in bangla mode on an avro_phonetic layout
    if (
      mode === 'bangla' &&
      layout.engineType === 'avro_phonetic' &&
      /^[a-zA-Z,`^:]$/.test(rawOutput)
    ) {
      if (tapCount > 1 && replaceCount > 0 && composingRoman.length >= replaceCount) {
        setComposingRoman((c) => c.slice(0, -replaceCount) + rawOutput);
      } else {
        setComposingRoman((c) => c + rawOutput);
      }
      return;
    }

    if (composingRoman) {
      flushComposing(rawOutput);
      return;
    }

    commitTextAtCursor(rawOutput, replaceCount);
  };

  const handlePointerDown = (key: KeyDefinition) => {
    longPressTriggeredRef.current = false;
    if (key.longPressOutput || (key.longPressAlternatives && key.longPressAlternatives.length > 0)) {
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTriggeredRef.current = true;
        if (key.longPressAlternatives && key.longPressAlternatives.length > 0) {
          setLongPressKey(key);
        } else if (key.longPressOutput) {
          triggerKeyFeedback(soundSettings, key.id, Boolean(key.isSpecial));
          if (
            mode === 'bangla' &&
            layout.engineType === 'avro_phonetic' &&
            /^[a-zA-Z]$/.test(key.longPressOutput)
          ) {
            setComposingRoman((c) => c + key.longPressOutput);
          } else {
            flushComposing();
            commitTextAtCursor(key.longPressOutput);
          }
        }
      }, 420);
    }
  };

  const handlePointerUpOrLeave = () => {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const startVoiceTyping = () => {
    if (!speechSupported) {
      setVoiceStatusNote(
        'Browser speech recognition is unavailable in this environment. Use the quick Bangla phrase simulation or edit the transcript box manually below.'
      );
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechCtor) return;

    try {
      const rec = new SpeechCtor();
      rec.lang = voiceLang;
      rec.continuous = voiceSettings.continuous;
      rec.interimResults = true;
      setVoiceStatusNote(null);

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        let finalStr = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalStr += chunk;
          } else {
            interim += chunk;
          }
        }
        setInterimTranscript(interim);
        if (finalStr) {
          let processed = finalStr.trim();
          if (voiceSettings.autoPunctuation && voiceLang === 'bn-BD' && !/[।?!]$/.test(processed)) {
            processed += '। ';
          } else {
            processed += ' ';
          }
          commitTextAtCursor(processed);
          setInterimTranscript('');
        }
      };

      rec.onerror = (ev) => {
        setIsListening(false);
        setVoiceStatusNote(
          ev.error === 'not-allowed'
            ? 'Microphone access was denied. Enable microphone permission in your browser settings.'
            : `Voice recognition stopped (${ev.error}). You can type or retry.`
        );
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceStatusNote('Unable to start microphone capture.');
      setIsListening(false);
    }
  };

  const stopVoiceTyping = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  };

  const activeRows = useMemo(() => {
    const modeRows =
      mode === 'emoji'
        ? layout.rowsByMode.bangla
        : layout.rowsByMode[mode] || layout.rowsByMode.bangla;
    if (!layout.showNumberRow && (mode === 'bangla' || mode === 'english')) {
      return modeRows.filter((_, idx) => idx !== 0);
    }
    return modeRows;
  }, [layout, mode]);

  const filteredClipboard = useMemo(() => {
    const q = clipSearch.trim().toLowerCase();
    return [...clipboard]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt)
      .filter(
        (c) =>
          !q ||
          c.text.toLowerCase().includes(q) ||
          (c.title && c.title.toLowerCase().includes(q)) ||
          c.category.toLowerCase().includes(q)
      );
  }, [clipboard, clipSearch]);

  const getKeyboardBgStyle = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      width: `${appearance.keyboardWidthPercent}%`,
      opacity: appearance.keyboardOpacity,
      fontFamily: appearance.fontFamily,
    };

    if (appearance.backgroundType === 'gradient') {
      return { ...base, background: appearance.gradientCss };
    }
    if (appearance.backgroundType === 'glassmorphism') {
      return {
        ...base,
        background: appearance.gradientCss,
        backdropFilter: 'blur(16px)',
      };
    }
    if (appearance.backgroundType === 'animated_aurora') {
      return {
        ...base,
        background:
          'linear-gradient(-45deg, #0f172a, #115e59, #1e3a8a, #312e81)',
      };
    }
    if (appearance.backgroundType === 'animated_wave') {
      return {
        ...base,
        background:
          'radial-gradient(circle at 20% 20%, rgba(20,184,166,0.35), transparent 55%), radial-gradient(circle at 80% 80%, rgba(59,130,246,0.3), transparent 50%), #0f172a',
      };
    }
    if (appearance.backgroundType === 'animated_grid') {
      return {
        ...base,
        backgroundColor: appearance.keyboardBgColor,
        backgroundImage:
          'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      };
    }
    return { ...base, backgroundColor: appearance.keyboardBgColor };
  };

  const getShadowStyle = (depth: KeyboardAppearance['keyShadowDepth']) => {
    if (depth === 'none') return 'none';
    if (depth === 'subtle') return '0 1px 2px rgba(15, 23, 42, 0.16)';
    return '0 3px 0 rgba(15, 23, 42, 0.35), 0 4px 8px rgba(15, 23, 42, 0.18)';
  };

  const getKeyAnimClass = (keyId: string) => {
    if (
      soundSettings.effectsDisabledForPerformance ||
      !activeKeyAnim ||
      activeKeyAnim.id !== keyId
    ) {
      return '';
    }
    switch (soundSettings.animationStyle) {
      case 'bounce':
        return 'animate-key-bounce';
      case 'scale':
        return 'scale-95';
      case 'glow':
        return 'ring-2 ring-teal-400 brightness-110';
      case 'arcade':
        return 'animate-key-arcade';
      default:
        return '';
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Live Output Text Pad */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              Live Input Test Pad
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{text.length} chars</span>
            {composingRoman && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-teal-700 dark:text-teal-400">
                  Composing: {composingRoman} → {phoneticResult.output}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Active keyboard layout"
              value={layout.id}
              onChange={(e) => {
                flushComposing();
                onSelectLayout(e.target.value);
              }}
              className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {layouts.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setComposingRoman('');
                setText('');
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Clear
            </button>
          </div>
        </div>

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={compact ? 3 : 4}
          style={{ fontFamily: appearance.fontFamily }}
          placeholder="Tap the Bangla keyboard keys below or use voice typing..."
          className="w-full resize-none bg-transparent text-base leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
        />

        {/* Avro Phonetic Suggestions Bar */}
        {composingRoman && phoneticResult.suggestions.length > 0 && (
          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
            <span className="text-xs text-slate-500 shrink-0">Suggestions:</span>
            {phoneticResult.suggestions.map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => {
                  setComposingRoman('');
                  commitTextAtCursor(sug + ' ');
                }}
                className="px-3 py-1 text-sm font-medium rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 dark:hover:bg-teal-900 whitespace-nowrap shrink-0"
              >
                {sug}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Keyboard Frame */}
      <div className="flex justify-center">
        <div
          style={getKeyboardBgStyle()}
          className={`relative overflow-hidden rounded-2xl border border-slate-300/80 dark:border-slate-700/80 shadow-md transition-all ${
            appearance.backgroundType === 'animated_aurora' ? 'animate-bornomala-aurora' : ''
          }`}
        >
          {/* Background Image Layer */}
          {appearance.backgroundType === 'image' && appearance.backgroundImageUrl && (
            <>
              <img
                src={appearance.backgroundImageUrl}
                alt="Keyboard wallpaper"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute inset-0 bg-slate-950/45 pointer-events-none" />
            </>
          )}

          {/* Background Video Layer */}
          {appearance.backgroundType === 'video' && appearance.backgroundVideoUrl && (
            <>
              <video
                src={appearance.backgroundVideoUrl}
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute inset-0 bg-slate-950/45 pointer-events-none" />
            </>
          )}

          <div className="relative z-10 p-2 sm:p-2.5">
            {/* Mode Switch + Advanced Text Editing Toolbar */}
            <div className="flex items-center gap-1.5 pb-2 mb-2 border-b border-black/10 dark:border-white/10 overflow-x-auto">
              <div className="flex items-center gap-1 pr-2 mr-1 border-r border-black/10 dark:border-white/10 shrink-0">
                {(['bangla', 'english', 'numbers', 'symbols'] as KeyboardMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      flushComposing();
                      setDrawer('none');
                      setMode(m);
                    }}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      mode === m
                        ? 'bg-teal-700 text-white'
                        : 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-black/10 dark:hover:bg-white/20'
                    }`}
                  >
                    {m === 'bangla'
                      ? 'বাংলা'
                      : m === 'english'
                        ? 'EN'
                        : m === 'numbers'
                          ? '123'
                          : 'Sym'}
                  </button>
                ))}
              </div>

              {toolbarButtons
                .filter((b) => b.enabled)
                .map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => handleToolbarAction(btn.action)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      (btn.action === 'clipboard' && drawer === 'clipboard') ||
                      (btn.action === 'voice' && drawer === 'voice') ||
                      (btn.action === 'emoji' && drawer === 'emoji')
                        ? 'bg-teal-700 text-white'
                        : 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-100 hover:bg-black/10 dark:hover:bg-white/20'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
            </div>

            {/* Inline Clipboard / Emoji / Voice Drawers */}
            {drawer === 'clipboard' && (
              <div className="mb-2 rounded-xl bg-white/95 dark:bg-slate-900/95 p-2.5 border border-slate-200 dark:border-slate-700 max-h-56 overflow-y-auto">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-1 bg-slate-100 dark:bg-slate-800 rounded-lg px-2.5 py-1">
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={clipSearch}
                      onChange={(e) => setClipSearch(e.target.value)}
                      placeholder="Search clipboard history..."
                      className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    aria-label="Close clipboard"
                    className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {filteredClipboard.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No matching clipboard entries.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {filteredClipboard.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          flushComposing();
                          commitTextAtCursor(item.text);
                          onUseClipboardItem(item.id);
                        }}
                        className="text-left p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                          <span className="truncate font-medium">
                            {item.title || item.category}
                          </span>
                          {item.pinned && <Pin className="w-3 h-3 text-teal-600 shrink-0" />}
                        </div>
                        <p className="text-xs text-slate-900 dark:text-slate-100 truncate">
                          {item.text}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {drawer === 'emoji' && (
              <div className="mb-2 rounded-xl bg-white/95 dark:bg-slate-900/95 p-2.5 border border-slate-200 dark:border-slate-700 max-h-56 overflow-y-auto">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Smile className="w-3.5 h-3.5 text-teal-600" />
                    Emoji, Arrows & Bangla Symbols
                  </span>
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {BANGLA_REFERENCE_CHARTS.emojiGroups.map((grp) => (
                    <div key={grp.name}>
                      <div className="text-[11px] text-slate-500 mb-1">{grp.name}</div>
                      <div className="flex flex-wrap gap-1">
                        {grp.items.map((sym) => (
                          <button
                            key={sym}
                            type="button"
                            onClick={() => {
                              flushComposing();
                              commitTextAtCursor(sym);
                            }}
                            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-base"
                          >
                            {sym}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {drawer === 'voice' && (
              <div className="mb-2 rounded-xl bg-white/95 dark:bg-slate-900/95 p-3 border border-slate-200 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => (isListening ? stopVoiceTyping() : startVoiceTyping())}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                        isListening
                          ? 'bg-rose-600 text-white'
                          : 'bg-teal-700 text-white hover:bg-teal-800'
                      }`}
                    >
                      {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      {isListening ? 'Stop Listening' : 'Start Voice Typing'}
                    </button>

                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => setVoiceLang('bn-BD')}
                        className={`px-2 py-1 text-[11px] rounded-md ${
                          voiceLang === 'bn-BD'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        বাংলা (bn-BD)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVoiceLang('en-US')}
                        className={`px-2 py-1 text-[11px] rounded-md ${
                          voiceLang === 'en-US'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        English (en-US)
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      stopVoiceTyping();
                      setDrawer('none');
                    }}
                    className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {interimTranscript && (
                  <p className="text-xs text-teal-700 dark:text-teal-300 mb-1.5">
                    Live transcription: {interimTranscript}
                  </p>
                )}
                {voiceStatusNote && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">
                    {voiceStatusNote}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  <span>Quick fallback phrases:</span>
                  {['আমি বাংলায় লিখছি।', 'আপনি কেমন আছেন?', 'ধন্যবাদ, ভালো থাকবেন।'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => commitTextAtCursor(p + ' ')}
                      className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Long-Press Alternatives Popup */}
            {longPressKey && longPressKey.longPressAlternatives && (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-slate-900 text-white px-3 py-2 border border-slate-700">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-slate-400 mr-1">
                    Long-press ({longPressKey.label}):
                  </span>
                  {longPressKey.longPressAlternatives.map((alt) => (
                    <button
                      key={alt}
                      type="button"
                      onClick={() => {
                        commitTextAtCursor(alt);
                        setLongPressKey(null);
                      }}
                      className="min-w-[34px] h-8 px-2 rounded-lg bg-slate-800 hover:bg-teal-600 text-sm font-medium"
                    >
                      {alt}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setLongPressKey(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Close
                </button>
              </div>
            )}

            {/* Keyboard Rows */}
            <div
              className="flex flex-col"
              style={{ gap: `${appearance.verticalGap}px` }}
            >
              {activeRows.map((row) => {
                const rowH = Math.round(
                  (row.heightPx || appearance.rowHeightPx) * appearance.keyboardHeightScale
                );
                return (
                  <div
                    key={row.id}
                    className="flex items-stretch w-full"
                    style={{
                      gap: `${appearance.horizontalGap}px`,
                      minHeight: `${rowH}px`,
                    }}
                  >
                    {row.keys.map((key) => {
                      const isSpecial = Boolean(key.isSpecial);
                      const bg =
                        key.bgColor ||
                        (isSpecial ? appearance.specialKeyBgColor : appearance.keyBgColor);
                      const fg =
                        key.textColor ||
                        (isSpecial ? appearance.specialKeyTextColor : appearance.keyTextColor);
                      const border = key.borderColor || appearance.keyBorderColor;
                      const displayLabel =
                        shiftActive && key.shiftLabel ? key.shiftLabel : key.label;
                      const isSelectedInDesigner = selectedKeyId === key.id;
                      const showRipple =
                        !soundSettings.effectsDisabledForPerformance &&
                        soundSettings.animationStyle === 'ripple' &&
                        activeKeyAnim?.id === key.id;

                      return (
                        <button
                          key={key.id}
                          type="button"
                          onPointerDown={() => handlePointerDown(key)}
                          onPointerUp={handlePointerUpOrLeave}
                          onPointerLeave={handlePointerUpOrLeave}
                          onClick={() => {
                            if (longPressTriggeredRef.current) return;
                            handleKeyPress(key);
                          }}
                          style={{
                            flexGrow: key.widthWeight,
                            flexBasis: 0,
                            minHeight: `${key.heightPx || rowH}px`,
                            backgroundColor: bg,
                            color: fg,
                            borderColor: isSelectedInDesigner ? '#0D9488' : border,
                            borderWidth: `${isSelectedInDesigner ? 2 : appearance.keyBorderWidth}px`,
                            borderStyle: 'solid',
                            borderRadius: `${appearance.keyCornerRadius}px`,
                            boxShadow: getShadowStyle(appearance.keyShadowDepth),
                            opacity: appearance.keyOpacity,
                            fontSize: `${appearance.keyFontSize}px`,
                            fontWeight: appearance.keyFontWeight,
                            transform:
                              key.offsetX || key.offsetY
                                ? `translate(${key.offsetX || 0}px, ${key.offsetY || 0}px)`
                                : undefined,
                            ['--key-anim-ms' as string]: `${soundSettings.animationSpeedMs}ms`,
                          }}
                          className={`relative overflow-hidden select-none flex items-center justify-center transition-transform duration-75 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${getKeyAnimClass(
                            key.id
                          )}`}
                        >
                          {showRipple && (
                            <span
                              key={activeKeyAnim?.stamp}
                              className="animate-key-ripple absolute inset-0 rounded-full bg-teal-400/35 pointer-events-none"
                            />
                          )}

                          {key.secondaryLabel && (
                            <span className="absolute top-0.5 right-1 text-[9px] leading-none opacity-65 pointer-events-none">
                              {key.secondaryLabel}
                            </span>
                          )}

                          {tapBadge?.keyId === key.id && (
                            <span className="absolute top-0.5 left-1 text-[9px] font-mono font-semibold text-teal-500 pointer-events-none">
                              {tapBadge.count}x
                            </span>
                          )}

                          <span className="truncate px-0.5 pointer-events-none">
                            {key.actionType === 'shift' && shiftActive ? '⬆' : displayLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Subtle Footer Action Row */}
            <div className="mt-2 pt-1.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <span>{layout.name}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {soundSettings.soundEnabled ? (
                    <span className="inline-flex items-center gap-1">
                      <Volume2 className="w-3 h-3" /> {soundSettings.soundProfile}
                    </span>
                  ) : (
                    'Muted'
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(text).catch(() => {});
                    if (text.trim()) onAddClipboardItem(text);
                  }}
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <Copy className="w-3 h-3" /> Save to Clipboard
                </button>
                <button
                  type="button"
                  onClick={() => setDrawer('none')}
                  className="inline-flex items-center gap-0.5 opacity-75 hover:opacity-100"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
