import React, { useMemo } from 'react';
import { useGameStore } from '../../store/gameStore';

/**
 * Opt-in observable transaction barrier & storage fault panel enabled only via `?debugBarrier=1`.
 * Allows multi-tab real-browser verification to deterministically capture a pre-commit storage snapshot
 * in Tab A, commit an overlapping practical in Tab B, release Tab A's held write, and verify cold reload.
 */
export const TransactionBarrierDebugPanel: React.FC = () => {
  const enabled = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('debugBarrier') === '1';
  }, []);

  const xp = useGameStore((s) => s.xp);
  const debugHoldWrites = useGameStore((s) => s.debugHoldWrites);
  const debugSimulateStorageFailure = useGameStore((s) => s.debugSimulateStorageFailure);
  const heldBarrier = useGameStore((s) => s.heldBarrier);
  const pendingOperationKeys = useGameStore((s) => s.pendingOperationKeys);

  const setDebugHoldWrites = useGameStore((s) => s.setDebugHoldWrites);
  const releaseHeldWrites = useGameStore((s) => s.releaseHeldWrites);
  const setDebugSimulateStorageFailure = useGameStore((s) => s.setDebugSimulateStorageFailure);

  if (!enabled) return null;

  return (
    <aside
      aria-label="Persistence Transaction Barrier Controls"
      data-testid="qa-barrier-panel"
      className="fixed bottom-3 right-3 z-50 w-72 rounded-xl border border-cyan-400/50 bg-slate-950/95 p-3 text-[11px] text-slate-200 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between font-mono font-bold text-cyan-300">
        <span>QA Persistence Barrier</span>
        <span>
          XP:{xp} • Pending:{pendingOperationKeys.length}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          data-testid="qa-hold-writes-btn"
          aria-pressed={debugHoldWrites}
          onClick={() => setDebugHoldWrites(!debugHoldWrites)}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 font-semibold transition ${
            debugHoldWrites
              ? 'border-amber-300 bg-amber-400 text-slate-950'
              : 'border-white/15 bg-slate-900 text-slate-200 hover:border-cyan-400'
          }`}
        >
          {debugHoldWrites ? 'Holding Snapshot (ON)' : 'Hold Next Snapshot'}
        </button>

        <button
          type="button"
          data-testid="qa-fail-storage-btn"
          aria-pressed={debugSimulateStorageFailure}
          onClick={() => setDebugSimulateStorageFailure(!debugSimulateStorageFailure)}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 font-semibold transition ${
            debugSimulateStorageFailure
              ? 'border-rose-300 bg-rose-500 text-slate-950'
              : 'border-white/15 bg-slate-900 text-slate-200 hover:border-rose-400'
          }`}
        >
          {debugSimulateStorageFailure ? 'Storage Blocked (ON)' : 'Block Storage'}
        </button>
      </div>

      {heldBarrier && (
        <div
          data-testid="qa-barrier-held-status"
          className="mt-2 space-y-1.5 rounded-lg border border-amber-400/40 bg-amber-950/50 p-2 text-amber-100"
        >
          <div>
            <strong>Barrier Held:</strong> captured pre-commit snapshot (
            {heldBarrier.capturedRollupRaw ? 'existing save' : 'clean 0 XP'}) • queued{' '}
            {heldBarrier.queuedKeys.length} op(s).
          </div>
          <button
            type="button"
            data-testid="qa-release-writes-btn"
            onClick={() => releaseHeldWrites()}
            className="w-full cursor-pointer rounded bg-emerald-400 py-1 font-bold text-slate-950 hover:bg-emerald-300"
          >
            Finish Held Write
          </button>
        </div>
      )}
    </aside>
  );
};
