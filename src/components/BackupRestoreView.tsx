import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { AutoBackupEntry, BackupPayload } from '../types/keyboard';

interface BackupRestoreViewProps {
  backupPayload: BackupPayload;
  autoBackups: AutoBackupEntry[];
  autoBackupEnabled: boolean;
  backupLocationLabel: string;
  onUpdateBackupSettings: (enabled: boolean, location: string) => void;
  onCreateSnapshotNow: () => void;
  onRestorePayload: (payload: BackupPayload) => void;
  onDeleteSnapshot: (id: string) => void;
  onFactoryReset: () => void;
}

export const BackupRestoreView: React.FC<BackupRestoreViewProps> = ({
  backupPayload,
  autoBackups,
  autoBackupEnabled,
  backupLocationLabel,
  onUpdateBackupSettings,
  onCreateSnapshotNow,
  onRestorePayload,
  onDeleteSnapshot,
  onFactoryReset,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bornomala-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Full JSON backup exported.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as BackupPayload;
        if (parsed && Array.isArray(parsed.layouts) && Array.isArray(parsed.themes)) {
          onRestorePayload(parsed);
          setStatusMsg('Backup restored successfully.');
        } else {
          setStatusMsg('Invalid backup file format.');
        }
      } catch {
        setStatusMsg('Unable to parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 text-xs">
      {statusMsg && (
        <div className="rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50 dark:bg-teal-950/40 px-4 py-2.5 text-teal-800 dark:text-teal-200">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export / Import */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Full Configuration Export & Restore
            </h3>
            <p className="text-slate-500">
              Back up all custom layouts, phonetic rules, conditional rules, themes, fonts, sound settings, and clipboard history into one JSON file.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white font-medium hover:bg-teal-800"
            >
              <Download className="w-3.5 h-3.5" /> Export Full JSON Backup
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Upload className="w-3.5 h-3.5" /> Import & Restore JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              onChange={handleImportJson}
              className="hidden"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Automatic Local Backups
              </span>
              <input
                type="checkbox"
                checked={autoBackupEnabled}
                onChange={(e) =>
                  onUpdateBackupSettings(e.target.checked, backupLocationLabel)
                }
                className="rounded border-slate-300 text-teal-700"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-slate-500">Backup Storage Location / Folder Label</span>
              <input
                type="text"
                value={backupLocationLabel}
                onChange={(e) =>
                  onUpdateBackupSettings(autoBackupEnabled, e.target.value)
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5"
              />
            </label>
          </div>
        </div>

        {/* Snapshots & Recovery */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recovery Snapshots & Reset
              </h3>
              <p className="text-slate-500">
                Restore any local checkpoint or reset everything to factory defaults.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onCreateSnapshotNow();
                setStatusMsg('New local backup snapshot saved.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Save Snapshot
            </button>
          </div>

          <div className="max-h-52 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
            {autoBackups.length === 0 ? (
              <p className="p-4 text-center text-slate-500">No snapshots saved yet.</p>
            ) : (
              autoBackups.map((snap) => (
                <div
                  key={snap.id}
                  className="px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      {snap.label}
                    </div>
                    <div className="text-slate-500 tabular-nums">
                      {new Date(snap.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const parsed = JSON.parse(snap.payloadJson) as BackupPayload;
                          onRestorePayload(parsed);
                          setStatusMsg(`Restored snapshot from ${new Date(snap.createdAt).toLocaleTimeString()}.`);
                        } catch {
                          setStatusMsg('Snapshot corrupted.');
                        }
                      }}
                      className="px-2.5 py-1 rounded bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 font-medium hover:bg-teal-100"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSnapshot(snap.id)}
                      aria-label="Delete snapshot"
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-slate-500">
              Restore all layouts, rules, themes, and settings to initial defaults.
            </span>
            <button
              type="button"
              onClick={() => {
                onFactoryReset();
                setStatusMsg('Factory reset completed.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Factory Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
