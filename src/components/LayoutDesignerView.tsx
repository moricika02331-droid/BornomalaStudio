import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { BANGLA_REFERENCE_CHARTS, DEFAULT_LAYOUTS } from '../data/presets';
import {
  KeyActionType,
  KeyboardLayout,
  KeyboardMode,
  KeyDefinition,
  LayoutEngineType,
} from '../types/keyboard';

interface LayoutDesignerViewProps {
  layouts: KeyboardLayout[];
  activeLayout: KeyboardLayout;
  onSelectLayout: (id: string) => void;
  onUpdateLayout: (updated: KeyboardLayout) => void;
  onCreateLayout: (layout: KeyboardLayout) => void;
  onDeleteLayout: (id: string) => void;
}

export const LayoutDesignerView: React.FC<LayoutDesignerViewProps> = ({
  layouts,
  activeLayout,
  onSelectLayout,
  onUpdateLayout,
  onCreateLayout,
  onDeleteLayout,
}) => {
  const [editMode, setEditMode] = useState<Exclude<KeyboardMode, 'emoji'>>('bangla');
  const [selectedCoords, setSelectedCoords] = useState<{ rowIdx: number; keyIdx: number } | null>({
    rowIdx: 1,
    keyIdx: 0,
  });
  const [dragOrigin, setDragOrigin] = useState<{ rowIdx: number; keyIdx: number } | null>(null);
  const [newLayoutName, setNewLayoutName] = useState('');
  const [showBanglaPalette, setShowBanglaPalette] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const rows = activeLayout.rowsByMode[editMode];
  const selectedKey: KeyDefinition | null =
    selectedCoords && rows[selectedCoords.rowIdx]?.keys[selectedCoords.keyIdx]
      ? rows[selectedCoords.rowIdx].keys[selectedCoords.keyIdx]
      : null;

  const updateRows = (nextRows: typeof rows) => {
    onUpdateLayout({
      ...activeLayout,
      rowsByMode: {
        ...activeLayout.rowsByMode,
        [editMode]: nextRows,
      },
    });
  };

  const updateSelectedKey = (patch: Partial<KeyDefinition>) => {
    if (!selectedCoords) return;
    const nextRows = rows.map((row, rIdx) => {
      if (rIdx !== selectedCoords.rowIdx) return row;
      return {
        ...row,
        keys: row.keys.map((k, kIdx) =>
          kIdx === selectedCoords.keyIdx ? { ...k, ...patch } : k
        ),
      };
    });
    updateRows(nextRows);
  };

  const handleDropOnKey = (targetRowIdx: number, targetKeyIdx: number) => {
    if (!dragOrigin) return;
    if (dragOrigin.rowIdx === targetRowIdx && dragOrigin.keyIdx === targetKeyIdx) {
      setDragOrigin(null);
      return;
    }

    const cloned = rows.map((r) => ({ ...r, keys: [...r.keys] }));
    const [moved] = cloned[dragOrigin.rowIdx].keys.splice(dragOrigin.keyIdx, 1);
    cloned[targetRowIdx].keys.splice(targetKeyIdx, 0, moved);
    updateRows(cloned);
    setSelectedCoords({ rowIdx: targetRowIdx, keyIdx: targetKeyIdx });
    setDragOrigin(null);
  };

  const moveKeyHorizontally = (delta: -1 | 1) => {
    if (!selectedCoords) return;
    const { rowIdx, keyIdx } = selectedCoords;
    const targetIdx = keyIdx + delta;
    if (targetIdx < 0 || targetIdx >= rows[rowIdx].keys.length) return;
    const cloned = rows.map((r) => ({ ...r, keys: [...r.keys] }));
    const [moved] = cloned[rowIdx].keys.splice(keyIdx, 1);
    cloned[rowIdx].keys.splice(targetIdx, 0, moved);
    updateRows(cloned);
    setSelectedCoords({ rowIdx, keyIdx: targetIdx });
  };

  const addKeyToRow = (rowIdx: number) => {
    const id = `custom-${Date.now()}`;
    const newKey: KeyDefinition = {
      id,
      label: 'ক',
      output: 'ক',
      secondaryLabel: 'খ',
      doubleTapOutput: 'খ',
      actionType: 'char',
      widthWeight: 1,
    };
    const nextRows = rows.map((r, idx) =>
      idx === rowIdx ? { ...r, keys: [...r.keys, newKey] } : r
    );
    updateRows(nextRows);
    setSelectedCoords({ rowIdx, keyIdx: nextRows[rowIdx].keys.length - 1 });
  };

  const removeSelectedKey = () => {
    if (!selectedCoords) return;
    const { rowIdx, keyIdx } = selectedCoords;
    if (rows[rowIdx].keys.length <= 1) return;
    const nextRows = rows.map((r, idx) =>
      idx === rowIdx ? { ...r, keys: r.keys.filter((_, k) => k !== keyIdx) } : r
    );
    updateRows(nextRows);
    setSelectedCoords({ rowIdx, keyIdx: Math.max(0, keyIdx - 1) });
  };

  const addRow = () => {
    const newRow = {
      id: `row-${Date.now()}`,
      heightPx: 46,
      keys: [
        {
          id: `key-${Date.now()}-1`,
          label: 'অ',
          output: 'অ',
          actionType: 'char' as KeyActionType,
          widthWeight: 1,
        },
        {
          id: `key-${Date.now()}-2`,
          label: 'আ',
          output: 'আ',
          actionType: 'char' as KeyActionType,
          widthWeight: 1,
        },
      ],
    };
    updateRows([...rows, newRow]);
    setSelectedCoords({ rowIdx: rows.length, keyIdx: 0 });
  };

  const removeRow = (rowIdx: number) => {
    if (rows.length <= 1) return;
    const nextRows = rows.filter((_, idx) => idx !== rowIdx);
    updateRows(nextRows);
    setSelectedCoords({ rowIdx: 0, keyIdx: 0 });
  };

  const handleDuplicate = () => {
    const copy: KeyboardLayout = {
      ...JSON.parse(JSON.stringify(activeLayout)),
      id: `layout-${Date.now()}`,
      name: `${activeLayout.name} Copy`,
      isBuiltIn: false,
    };
    onCreateLayout(copy);
  };

  const handleCreateNewBlank = () => {
    const name = newLayoutName.trim() || `Custom Bangla ${layouts.length + 1}`;
    const base = JSON.parse(JSON.stringify(DEFAULT_LAYOUTS[1])) as KeyboardLayout;
    onCreateLayout({
      ...base,
      id: `layout-${Date.now()}`,
      name,
      description: 'User-designed custom Bangla keyboard layout.',
      engineType: 'custom',
      isBuiltIn: false,
    });
    setNewLayoutName('');
  };

  const handleResetLayout = () => {
    const preset = DEFAULT_LAYOUTS.find((l) => l.id === activeLayout.id) || DEFAULT_LAYOUTS[0];
    onUpdateLayout({
      ...JSON.parse(JSON.stringify(preset)),
      id: activeLayout.id,
      name: activeLayout.name,
    });
  };

  const handleExportSingleLayout = () => {
    const blob = new Blob([JSON.stringify(activeLayout, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeLayout.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSingleLayout = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as KeyboardLayout;
        if (parsed && parsed.rowsByMode) {
          onCreateLayout({
            ...parsed,
            id: `imported-${Date.now()}`,
            isBuiltIn: false,
          });
        }
      } catch {
        // Invalid JSON ignored safely
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Layout Selector & Actions Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={activeLayout.id}
              onChange={(e) => onSelectLayout(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              {layouts.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={activeLayout.name}
              onChange={(e) => onUpdateLayout({ ...activeLayout, name: e.target.value })}
              aria-label="Rename layout"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-slate-100 w-52"
            />

            <select
              value={activeLayout.engineType}
              onChange={(e) =>
                onUpdateLayout({
                  ...activeLayout,
                  engineType: e.target.value as LayoutEngineType,
                })
              }
              aria-label="Layout engine type"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="avro_phonetic">Avro Phonetic Engine</option>
              <option value="probhat">Direct Bangla (Probhat)</option>
              <option value="traditional">Traditional Fixed</option>
              <option value="custom">Custom Mapping</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDuplicate}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" /> Duplicate
            </button>
            <button
              type="button"
              onClick={handleExportSingleLayout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" /> Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportSingleLayout}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleResetLayout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            {layouts.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteLayout(activeLayout.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newLayoutName}
              onChange={(e) => setNewLayoutName(e.target.value)}
              placeholder="New layout name..."
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleCreateNewBlank}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Create Layout
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={activeLayout.showNumberRow}
              onChange={(e) =>
                onUpdateLayout({ ...activeLayout, showNumberRow: e.target.checked })
              }
              className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            Show customizable number row
          </label>
        </div>
      </div>

      {/* Main Split: Drag-and-Drop Canvas + Key Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Visual Drag-and-Drop Designer */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['bangla', 'english', 'numbers', 'symbols'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setEditMode(m);
                    setSelectedCoords({ rowIdx: 0, keyIdx: 0 });
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    editMode === m
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m === 'bangla'
                    ? 'Bangla Layer'
                    : m === 'english'
                      ? 'English Layer'
                      : m === 'numbers'
                        ? 'Numpad'
                        : 'Symbols'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Drag and drop any key to reorder across rows, or select a key to customize its labels, colors, dimensions, offsets, and multi-tap outputs.
          </p>

          <div className="space-y-2.5 bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            {rows.map((row, rowIdx) => (
              <div key={row.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Row {rowIdx + 1}</span>
                    <span>·</span>
                    <label className="inline-flex items-center gap-1">
                      Height:
                      <input
                        type="number"
                        min={32}
                        max={84}
                        value={row.heightPx || 46}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 46;
                          updateRows(
                            rows.map((r, idx) => (idx === rowIdx ? { ...r, heightPx: val } : r))
                          );
                        }}
                        className="w-14 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[11px] tabular-nums"
                      />
                      px
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addKeyToRow(rowIdx)}
                      className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
                    >
                      + Add Key
                    </button>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(rowIdx)}
                        className="text-rose-600 dark:text-rose-400 hover:underline"
                      >
                        Remove Row
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-stretch gap-1.5 min-h-[46px]">
                  {row.keys.map((key, keyIdx) => {
                    const isSelected =
                      selectedCoords?.rowIdx === rowIdx && selectedCoords?.keyIdx === keyIdx;
                    return (
                      <button
                        key={key.id}
                        type="button"
                        draggable
                        onDragStart={() => setDragOrigin({ rowIdx, keyIdx })}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropOnKey(rowIdx, keyIdx)}
                        onClick={() => setSelectedCoords({ rowIdx, keyIdx })}
                        style={{
                          flexGrow: key.widthWeight,
                          flexBasis: 0,
                          backgroundColor:
                            key.bgColor ||
                            (key.isSpecial ? '#E2E8F0' : '#FFFFFF'),
                          color: key.textColor || '#0F172A',
                          borderColor: isSelected ? '#0F766E' : key.borderColor || '#CBD5E1',
                          transform:
                            key.offsetX || key.offsetY
                              ? `translate(${key.offsetX || 0}px, ${key.offsetY || 0}px)`
                              : undefined,
                        }}
                        className={`relative rounded-lg border-2 px-1 py-2 text-sm font-medium flex flex-col items-center justify-center cursor-grab active:cursor-grabbing transition-shadow ${
                          isSelected ? 'ring-2 ring-teal-500 shadow-sm' : ''
                        }`}
                      >
                        {key.secondaryLabel && (
                          <span className="absolute top-0.5 right-1 text-[9px] opacity-65">
                            {key.secondaryLabel}
                          </span>
                        )}
                        <span className="truncate max-w-full">{key.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Bangla Character Picker */}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowBanglaPalette((v) => !v)}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              {showBanglaPalette
                ? 'Hide Bangla Alphabet Quick-Assign Palette'
                : 'Open Bangla Alphabet Quick-Assign Palette (স্বরবর্ণ, ব্যঞ্জনবর্ণ, কার ও যুক্তবর্ণ)'}
            </button>

            {showBanglaPalette && (
              <div className="mt-3 space-y-2.5 text-xs">
                <div>
                  <div className="text-slate-500 mb-1">স্বরবর্ণ (Vowels)</div>
                  <div className="flex flex-wrap gap-1">
                    {BANGLA_REFERENCE_CHARTS.swarabarna.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => updateSelectedKey({ label: ch, output: ch })}
                        className="w-8 h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-teal-50 dark:hover:bg-teal-950 font-medium"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">ব্যঞ্জনবর্ণ (Consonants)</div>
                  <div className="flex flex-wrap gap-1">
                    {BANGLA_REFERENCE_CHARTS.byanjonbarna.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => updateSelectedKey({ label: ch, output: ch })}
                        className="w-8 h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-teal-50 dark:hover:bg-teal-950 font-medium"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">কার, ফলা ও যুক্তবর্ণ</div>
                  <div className="flex flex-wrap gap-1">
                    {[...BANGLA_REFERENCE_CHARTS.karAndFola, ...BANGLA_REFERENCE_CHARTS.juktakshar].map(
                      (ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => updateSelectedKey({ label: ch, output: ch })}
                          className="min-w-[32px] px-1.5 h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-teal-50 dark:hover:bg-teal-950 font-medium"
                        >
                          {ch}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Individual Key Inspector */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          {!selectedKey ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Select a key from the keyboard preview to edit its properties.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Key Inspector · {selectedKey.label}
                  </h3>
                  <p className="text-xs text-slate-500">ID: {selectedKey.id}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveKeyHorizontally(-1)}
                    aria-label="Move key left"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveKeyHorizontally(1)}
                    aria-label="Move key right"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={removeSelectedKey}
                    aria-label="Remove key"
                    className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">Key Label</span>
                  <input
                    type="text"
                    value={selectedKey.label}
                    onChange={(e) => updateSelectedKey({ label: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Secondary Label
                  </span>
                  <input
                    type="text"
                    value={selectedKey.secondaryLabel || ''}
                    onChange={(e) => updateSelectedKey({ secondaryLabel: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Single Tap Output
                  </span>
                  <input
                    type="text"
                    value={selectedKey.output}
                    onChange={(e) => updateSelectedKey({ output: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Action Type
                  </span>
                  <select
                    value={selectedKey.actionType}
                    onChange={(e) =>
                      updateSelectedKey({ actionType: e.target.value as KeyActionType })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-sm"
                  >
                    <option value="char">Character / Multi-char</option>
                    <option value="space">Space</option>
                    <option value="backspace">Backspace</option>
                    <option value="enter">Enter / Return</option>
                    <option value="shift">Shift Layer</option>
                    <option value="switch_mode">Switch Mode (bangla/english/numbers/symbols)</option>
                    <option value="emoji_toggle">Open Emoji Panel</option>
                    <option value="clipboard_toggle">Open Clipboard</option>
                    <option value="voice_toggle">Open Voice Typing</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Double Tap Output
                  </span>
                  <input
                    type="text"
                    value={selectedKey.doubleTapOutput || ''}
                    onChange={(e) => updateSelectedKey({ doubleTapOutput: e.target.value })}
                    placeholder="e.g. খ or া"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Triple Tap Output
                  </span>
                  <input
                    type="text"
                    value={selectedKey.tripleTapOutput || ''}
                    onChange={(e) => updateSelectedKey({ tripleTapOutput: e.target.value })}
                    placeholder="e.g. ক্ষ"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Long-Press Output
                  </span>
                  <input
                    type="text"
                    value={selectedKey.longPressOutput || ''}
                    onChange={(e) => updateSelectedKey({ longPressOutput: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Long-Press Popup List
                  </span>
                  <input
                    type="text"
                    value={(selectedKey.longPressAlternatives || []).join(', ')}
                    onChange={(e) =>
                      updateSelectedKey({
                        longPressAlternatives: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="ক, খ, ক্ষ"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm"
                  />
                </label>
              </div>

              {/* Dimensions & Free Repositioning */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Width Weight</span>
                      <span className="font-mono tabular-nums">{selectedKey.widthWeight}x</span>
                    </span>
                    <input
                      type="range"
                      min={0.6}
                      max={5}
                      step={0.1}
                      value={selectedKey.widthWeight}
                      onChange={(e) =>
                        updateSelectedKey({ widthWeight: Number(e.target.value) })
                      }
                      className="w-full accent-teal-700"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Custom Height</span>
                      <span className="font-mono tabular-nums">
                        {selectedKey.heightPx ? `${selectedKey.heightPx}px` : 'Row'}
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={2}
                      value={selectedKey.heightPx || 0}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        updateSelectedKey({ heightPx: v === 0 ? undefined : v });
                      }}
                      className="w-full accent-teal-700"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Offset X</span>
                      <span className="font-mono tabular-nums">{selectedKey.offsetX || 0}px</span>
                    </span>
                    <input
                      type="range"
                      min={-24}
                      max={24}
                      step={1}
                      value={selectedKey.offsetX || 0}
                      onChange={(e) => updateSelectedKey({ offsetX: Number(e.target.value) })}
                      className="w-full accent-teal-700"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Offset Y</span>
                      <span className="font-mono tabular-nums">{selectedKey.offsetY || 0}px</span>
                    </span>
                    <input
                      type="range"
                      min={-16}
                      max={16}
                      step={1}
                      value={selectedKey.offsetY || 0}
                      onChange={(e) => updateSelectedKey({ offsetY: Number(e.target.value) })}
                      className="w-full accent-teal-700"
                    />
                  </label>
                </div>
              </div>

              {/* Per-Key Colors */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Individual Key Colors
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedKey({
                        bgColor: undefined,
                        textColor: undefined,
                        borderColor: undefined,
                      })
                    }
                    className="text-[11px] text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    Use Theme Default
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 p-1.5">
                    <input
                      type="color"
                      value={selectedKey.bgColor || '#ffffff'}
                      onChange={(e) => updateSelectedKey({ bgColor: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span>Bg</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 p-1.5">
                    <input
                      type="color"
                      value={selectedKey.textColor || '#0f172a'}
                      onChange={(e) => updateSelectedKey({ textColor: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span>Text</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 p-1.5">
                    <input
                      type="color"
                      value={selectedKey.borderColor || '#cbd5e1'}
                      onChange={(e) => updateSelectedKey({ borderColor: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span>Border</span>
                  </label>
                </div>

                <label className="mt-3 inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedKey.isSpecial)}
                    onChange={(e) => updateSelectedKey({ isSpecial: e.target.checked })}
                    className="rounded border-slate-300 text-teal-700"
                  />
                  Mark as special function key (uses special key theme color)
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
