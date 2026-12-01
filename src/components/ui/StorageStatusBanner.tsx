import React from 'react';
import { AlertTriangle, Download, RefreshCw } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export const StorageStatusBanner: React.FC = () => {
  const storageError = useGameStore((s) => s.storageError);
  const pendingCount = useGameStore((s) => s.pendingOperationKeys.length);
  const retrySave = useGameStore((s) => s.retrySave);
  const exportSaveJson = useGameStore((s) => s.exportSaveJson);

  if (!storageError) return null;

  const count = Math.max(pendingCount, storageError.pendingCount);

  const handleDownloadBackup = () => {
    try {
      const json = exportSaveJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'veridian-bay-progress-backup.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // No-op if download blocked
    }
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      data-testid="storage-error-banner"
      className="fixed inset-x-3 bottom-16 z-50 mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/70 bg-amber-950/95 px-4 py-3 text-xs text-amber-100 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <div>
          <div className="font-bold text-white">
            Progress Not Saved to Browser Storage
            {count > 0 ? ` (${count} pending ${count === 1 ? 'change' : 'changes'})` : ''}
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-amber-200/95">
            {storageError.message}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => retrySave()}
          className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry Save
        </button>
        <button
          type="button"
          onClick={handleDownloadBackup}
          className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/50 bg-amber-900/60 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-800/70"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Backup JSON
        </button>
      </div>
    </div>
  );
};
