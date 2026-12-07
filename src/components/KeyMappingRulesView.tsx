import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import {
  ConditionalRule,
  ConditionType,
  KeyboardLayout,
  PhoneticCategory,
  PhoneticRule,
} from '../types/keyboard';
import { convertPhoneticToBangla, evaluateConditionalRules } from '../utils/avroEngine';

interface KeyMappingRulesViewProps {
  activeLayout: KeyboardLayout;
  onUpdateLayout: (updated: KeyboardLayout) => void;
  phoneticRules: PhoneticRule[];
  onUpdatePhoneticRules: (rules: PhoneticRule[]) => void;
  conditionalRules: ConditionalRule[];
  onUpdateConditionalRules: (rules: ConditionalRule[]) => void;
  multiTapWindowMs: number;
  onChangeMultiTapWindow: (ms: number) => void;
}

export const KeyMappingRulesView: React.FC<KeyMappingRulesViewProps> = ({
  activeLayout,
  onUpdateLayout,
  phoneticRules,
  onUpdatePhoneticRules,
  conditionalRules,
  onUpdateConditionalRules,
  multiTapWindowMs,
  onChangeMultiTapWindow,
}) => {
  const [tab, setTab] = useState<'phonetic' | 'multitap' | 'conditional'>('phonetic');
  const [catFilter, setCatFilter] = useState<'all' | PhoneticCategory>('all');
  const [search, setSearch] = useState('');
  const [liveTestInput, setLiveTestInput] = useState('ami bangladesh valobashi. kSh jNG');

  // New phonetic rule form
  const [newPattern, setNewPattern] = useState('');
  const [newOutput, setNewOutput] = useState('');
  const [newKarOutput, setNewKarOutput] = useState('');
  const [newCategory, setNewCategory] = useState<PhoneticCategory>('shortcut');

  // New conditional rule form
  const [condName, setCondName] = useState('');
  const [condTrigger, setCondTrigger] = useState('');
  const [condType, setCondType] = useState<ConditionType>('after_consonant');
  const [condValue, setCondValue] = useState('');
  const [condOutput, setCondOutput] = useState('');
  const [condContextSample, setCondContextSample] = useState('ক');
  const [condKeySample, setCondKeySample] = useState('আ');

  const liveTestResult = useMemo(
    () => convertPhoneticToBangla(liveTestInput, phoneticRules),
    [liveTestInput, phoneticRules]
  );

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return phoneticRules.filter((r) => {
      if (catFilter !== 'all' && r.category !== catFilter) return false;
      if (!q) return true;
      return (
        r.pattern.toLowerCase().includes(q) ||
        r.output.includes(q) ||
        (r.karOutput && r.karOutput.includes(q))
      );
    });
  }, [phoneticRules, catFilter, search]);

  const handleAddPhoneticRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPattern.trim() || !newOutput.trim()) return;
    const rule: PhoneticRule = {
      id: `pr-${Date.now()}`,
      pattern: newPattern.trim(),
      output: newOutput.trim(),
      karOutput: newKarOutput.trim() || undefined,
      category: newCategory,
      priority: newCategory === 'shortcut' ? 50 : 25,
      enabled: true,
    };
    onUpdatePhoneticRules([rule, ...phoneticRules]);
    setNewPattern('');
    setNewOutput('');
    setNewKarOutput('');
  };

  const handleAddConditionalRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!condName.trim() || !condTrigger || !condOutput) return;
    const rule: ConditionalRule = {
      id: `cr-${Date.now()}`,
      name: condName.trim(),
      triggerKey: condTrigger,
      conditionType: condType,
      conditionValue: condType === 'after_char' ? condValue : undefined,
      output: condOutput,
      enabled: true,
    };
    onUpdateConditionalRules([rule, ...conditionalRules]);
    setCondName('');
    setCondTrigger('');
    setCondOutput('');
    setCondValue('');
  };

  const condPreview = useMemo(() => {
    const matched = evaluateConditionalRules(condKeySample, condContextSample, conditionalRules);
    return matched !== null ? matched : condKeySample;
  }, [condKeySample, condContextSample, conditionalRules]);

  const updateKeyMultiTap = (
    rowIdx: number,
    keyIdx: number,
    field: 'output' | 'doubleTapOutput' | 'tripleTapOutput' | 'longPressOutput',
    val: string
  ) => {
    const nextBangla = activeLayout.rowsByMode.bangla.map((r, rI) =>
      rI === rowIdx
        ? {
            ...r,
            keys: r.keys.map((k, kI) => (kI === keyIdx ? { ...k, [field]: val } : k)),
          }
        : r
    );
    onUpdateLayout({
      ...activeLayout,
      rowsByMode: {
        ...activeLayout.rowsByMode,
        bangla: nextBangla,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('phonetic')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'phonetic'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Avro Phonetic & Shortcuts
          </button>
          <button
            type="button"
            onClick={() => setTab('multitap')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'multitap'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Multi-Tap & Long-Press Matrix
          </button>
          <button
            type="button"
            onClick={() => setTab('conditional')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'conditional'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Conditional Key Rules
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Multi-tap window:</span>
          <input
            type="range"
            min={200}
            max={700}
            step={20}
            value={multiTapWindowMs}
            onChange={(e) => onChangeMultiTapWindow(Number(e.target.value))}
            className="w-24 accent-teal-700"
          />
          <span className="font-mono tabular-nums">{multiTapWindowMs}ms</span>
        </div>
      </div>

      {/* Tab 1: Phonetic Rule Editor + Live Tester */}
      {tab === 'phonetic' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Live Tester */}
          <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Live Phonetic Engine Tester
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Test কার, ফলা, যুক্তবর্ণ (`,,`), and custom shortcuts in real time.
              </p>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Roman Input
              </span>
              <input
                type="text"
                value={liveTestInput}
                onChange={(e) => setLiveTestInput(e.target.value)}
                placeholder="Type Roman Bangla (e.g. ami bangla likhi)..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-mono"
              />
            </label>

            <div className="rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30 p-3">
              <div className="text-[11px] text-teal-800 dark:text-teal-300 mb-1">
                Converted Bangla Output
              </div>
              <div className="text-xl font-medium text-slate-900 dark:text-white break-words">
                {liveTestResult.output || '—'}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                Token Parsing Trace
              </div>
              <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                {liveTestResult.traces.map((t, i) => (
                  <div
                    key={`${t.token}-${i}`}
                    className="flex items-center justify-between px-3 py-1.5 text-xs"
                  >
                    <span className="font-mono text-slate-700 dark:text-slate-200">
                      &quot;{t.token}&quot;
                    </span>
                    <span className="text-slate-500">{t.rulePattern}</span>
                    <span className="font-semibold text-teal-700 dark:text-teal-400">
                      {t.output || '(inherent অ)'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Rules Table & Add Form */}
          <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <form
              onSubmit={handleAddPhoneticRule}
              className="grid grid-cols-1 sm:grid-cols-5 gap-2 pb-4 border-b border-slate-100 dark:border-slate-800"
            >
              <input
                type="text"
                value={newPattern}
                onChange={(e) => setNewPattern(e.target.value)}
                placeholder="Roman (e.g. bha)"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={newOutput}
                onChange={(e) => setNewOutput(e.target.value)}
                placeholder="Bangla (e.g. ভা)"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={newKarOutput}
                onChange={(e) => setNewKarOutput(e.target.value)}
                placeholder="Kar (optional)"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as PhoneticCategory)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
              >
                <option value="shortcut">Shortcut</option>
                <option value="vowel">Vowel + Kar</option>
                <option value="consonant">Consonant</option>
                <option value="fola">Fola</option>
                <option value="juktakshar">Juktakshar</option>
                <option value="punctuation">Punctuation</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Add Rule
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-[180px] rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5">
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search rules or shortcuts..."
                  className="w-full bg-transparent text-xs focus:outline-none"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as 'all' | PhoneticCategory)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
              >
                <option value="all">All Categories</option>
                <option value="vowel">Vowels</option>
                <option value="consonant">Consonants</option>
                <option value="juktakshar">Juktakshar</option>
                <option value="shortcut">Shortcuts</option>
                <option value="punctuation">Punctuation</option>
              </select>
            </div>

            <div className="max-h-96 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) =>
                        onUpdatePhoneticRules(
                          phoneticRules.map((r) =>
                            r.id === rule.id ? { ...r, enabled: e.target.checked } : r
                          )
                        )
                      }
                      className="rounded border-slate-300 text-teal-700"
                    />
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 w-20 truncate">
                      {rule.pattern}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="text-sm font-medium text-teal-700 dark:text-teal-400 w-24 truncate">
                      {rule.output}
                      {rule.karOutput ? ` (${rule.karOutput})` : ''}
                    </span>
                    <span className="text-slate-500 capitalize hidden sm:inline">
                      {rule.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePhoneticRules(phoneticRules.filter((r) => r.id !== rule.id))
                    }
                    aria-label={`Delete rule ${rule.pattern}`}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Multi-Tap & Long-Press Matrix */}
      {tab === 'multitap' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Multi-Tap & Long-Press Matrix · {activeLayout.name}
            </h3>
            <p className="text-xs text-slate-500">
              Configure distinct single-tap, double-tap, triple-tap, and long-press outputs for every key.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Key Label</th>
                  <th className="py-2 px-3 font-medium">Single Tap</th>
                  <th className="py-2 px-3 font-medium">Double Tap</th>
                  <th className="py-2 px-3 font-medium">Triple Tap</th>
                  <th className="py-2 pl-3 font-medium">Long Press</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeLayout.rowsByMode.bangla.flatMap((row, rIdx) =>
                  row.keys
                    .filter((k) => k.actionType === 'char')
                    .map((key) => {
                      const kIdx = row.keys.findIndex((x) => x.id === key.id);
                      return (
                        <tr key={key.id}>
                          <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">
                            {key.label}
                          </td>
                          <td className="py-1.5 px-3">
                            <input
                              type="text"
                              value={key.output}
                              onChange={(e) =>
                                updateKeyMultiTap(rIdx, kIdx, 'output', e.target.value)
                              }
                              className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                            />
                          </td>
                          <td className="py-1.5 px-3">
                            <input
                              type="text"
                              value={key.doubleTapOutput || ''}
                              onChange={(e) =>
                                updateKeyMultiTap(rIdx, kIdx, 'doubleTapOutput', e.target.value)
                              }
                              placeholder="—"
                              className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                            />
                          </td>
                          <td className="py-1.5 px-3">
                            <input
                              type="text"
                              value={key.tripleTapOutput || ''}
                              onChange={(e) =>
                                updateKeyMultiTap(rIdx, kIdx, 'tripleTapOutput', e.target.value)
                              }
                              placeholder="—"
                              className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                            />
                          </td>
                          <td className="py-1.5 pl-3">
                            <input
                              type="text"
                              value={key.longPressOutput || ''}
                              onChange={(e) =>
                                updateKeyMultiTap(rIdx, kIdx, 'longPressOutput', e.target.value)
                              }
                              placeholder="—"
                              className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                            />
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Conditional Rules */}
      {tab === 'conditional' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Conditional Key Mapping Rules
            </h3>

            <form
              onSubmit={handleAddConditionalRule}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800 text-xs"
            >
              <input
                type="text"
                value={condName}
                onChange={(e) => setCondName(e.target.value)}
                placeholder="Rule name (e.g. Auto আ-কার)"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
              />
              <input
                type="text"
                value={condTrigger}
                onChange={(e) => setCondTrigger(e.target.value)}
                placeholder="Trigger key output (e.g. আ)"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
              />
              <select
                value={condType}
                onChange={(e) => setCondType(e.target.value as ConditionType)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5"
              >
                <option value="after_consonant">After Bangla Consonant</option>
                <option value="after_vowel">After Bangla Vowel</option>
                <option value="word_start">At Word Start</option>
                <option value="after_char">After Specific Text</option>
              </select>
              {condType === 'after_char' ? (
                <input
                  type="text"
                  value={condValue}
                  onChange={(e) => setCondValue(e.target.value)}
                  placeholder="Preceding char (e.g. ।)"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                />
              ) : (
                <input
                  type="text"
                  value={condOutput}
                  onChange={(e) => setCondOutput(e.target.value)}
                  placeholder="Replacement output (e.g. া)"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                />
              )}
              {condType === 'after_char' && (
                <input
                  type="text"
                  value={condOutput}
                  onChange={(e) => setCondOutput(e.target.value)}
                  placeholder="Replacement output"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                />
              )}
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-teal-700 text-white font-medium hover:bg-teal-800"
              >
                <Plus className="w-3.5 h-3.5" /> Add Conditional Rule
              </button>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {conditionalRules.map((rule) => (
                <div
                  key={rule.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) =>
                        onUpdateConditionalRules(
                          conditionalRules.map((r) =>
                            r.id === rule.id ? { ...r, enabled: e.target.checked } : r
                          )
                        )
                      }
                      className="rounded border-slate-300 text-teal-700"
                    />
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {rule.name}
                      </div>
                      <div className="text-slate-500">
                        Key &quot;{rule.triggerKey}&quot; ({rule.conditionType}
                        {rule.conditionValue ? `: ${rule.conditionValue}` : ''}) → &quot;{rule.output}&quot;
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConditionalRules(
                        conditionalRules.filter((r) => r.id !== rule.id)
                      )
                    }
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Conditional Rule Simulator
            </h3>
            <label className="block space-y-1">
              <span className="text-slate-600 dark:text-slate-300">Text Before Cursor</span>
              <input
                type="text"
                value={condContextSample}
                onChange={(e) => setCondContextSample(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-slate-600 dark:text-slate-300">Pressed Key Output</span>
              <input
                type="text"
                value={condKeySample}
                onChange={(e) => setCondKeySample(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
              />
            </label>
            <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
              <span className="text-slate-500 block mb-1">Resulting Committed Text</span>
              <span className="text-lg font-semibold text-teal-700 dark:text-teal-400">
                {condContextSample + condPreview}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
