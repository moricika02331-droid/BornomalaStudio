import React, { useMemo, useState } from 'react';
import { Copy, Edit3, Lock, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { ClipboardCategory, ClipboardItem } from '../types/keyboard';

interface ClipboardManagerViewProps {
  items: ClipboardItem[];
  privacyMode: boolean;
  onTogglePrivacyMode: (val: boolean) => void;
  onAddItem: (text: string, title?: string, category?: ClipboardCategory) => void;
  onUpdateItem: (id: string, patch: Partial<ClipboardItem>) => void;
  onDeleteItem: (id: string) => void;
  onClearHistory: (keepPinned: boolean) => void;
}

export const ClipboardManagerView: React.FC<ClipboardManagerViewProps> = ({
  items,
  privacyMode,
  onTogglePrivacyMode,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onClearHistory,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ClipboardCategory>('All');
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');
  const [newCategory, setNewCategory] = useState<ClipboardCategory>('Phrases');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editText, setEditText] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...items]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt)
      .filter((item) => {
        if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          item.text.toLowerCase().includes(q) ||
          (item.title && item.title.toLowerCase().includes(q))
        );
      });
  }, [items, search, categoryFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    onAddItem(newText.trim(), newTitle.trim() || undefined, newCategory);
    setNewTitle('');
    setNewText('');
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Add Snippet & Privacy Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Smart Clipboard & Bangla Snippet Manager
            </h3>
            <p className="text-slate-500">
              Stored locally on device. Pin frequent phrases, organize into categories, and insert with one tap.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">
            <Lock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>Mask Sensitive Previews</span>
            <input
              type="checkbox"
              checked={privacyMode}
              onChange={(e) => onTogglePrivacyMode(e.target.checked)}
              className="rounded border-slate-300 text-teal-700"
            />
          </label>
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Label / Title (optional)"
            className="md:col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
          />
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Paste or type Bangla/English phrase..."
            className="md:col-span-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as ClipboardCategory)}
            className="md:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
          >
            <option value="Phrases">Phrases</option>
            <option value="Bangla">Bangla</option>
            <option value="Work">Work</option>
            <option value="General">General</option>
            <option value="Code">Code</option>
          </select>
          <button
            type="submit"
            className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-teal-700 text-white font-medium hover:bg-teal-800"
          >
            <Plus className="w-3.5 h-3.5" /> Save Item
          </button>
        </form>
      </div>

      {/* Filter & Bulk Clear */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 w-60">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clipboard..."
              className="w-full bg-transparent focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            {(['All', 'Bangla', 'Phrases', 'Work', 'General', 'Code'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  categoryFilter === cat
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onClearHistory(true)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Clear Unpinned
          </button>
          <button
            type="button"
            onClick={() => onClearHistory(false)}
            className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Clipboard List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-slate-500">
          No clipboard entries match your filter. Add a snippet above or copy text from the live editor.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-slate-500">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.title || 'Untitled Snippet'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.usageCount} uses</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateItem(item.id, { pinned: !item.pinned })}
                      aria-label="Pin item"
                      className={`p-1.5 rounded-lg ${
                        item.pinned
                          ? 'text-teal-700 bg-teal-50 dark:bg-teal-950/50'
                          : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setEditTitle(item.title || '');
                        setEditText(item.text);
                      }}
                      aria-label="Edit item"
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(item.text).catch(() => {})}
                      aria-label="Copy to system clipboard"
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label="Delete item"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Title"
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                    />
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={2}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateItem(item.id, { title: editTitle, text: editText });
                          setEditingId(null);
                        }}
                        className="px-3 py-1 rounded bg-teal-700 text-white font-medium"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 rounded border border-slate-200 dark:border-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-800 dark:text-slate-200 break-words">
                    {privacyMode ? '••••••••••••••••••••••' : item.text}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
