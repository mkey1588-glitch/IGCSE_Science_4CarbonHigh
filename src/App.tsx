import React, { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';
import { IslandCanvas } from './components/world/IslandCanvas';
import { TitleScreen } from './components/hud/TitleScreen';
import { IslandHUD } from './components/hud/IslandHUD';
import { QuestDialogModal } from './components/quests/QuestDialogModal';
import { VirtualLabModal } from './components/labs/VirtualLabModal';
import { ConstellationModal } from './components/constellation/ConstellationModal';
import { SyllabusCodexModal } from './components/codex/SyllabusCodexModal';
import { StorageStatusBanner } from './components/ui/StorageStatusBanner';
import { TransactionBarrierDebugPanel } from './components/ui/TransactionBarrierDebugPanel';
import { useFocusRestore } from './hooks/useFocusManagement';
import { useGameStore } from './store/gameStore';

export const App: React.FC = () => {
  const viewMode = useGameStore((s) => s.viewMode);
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);

  useFocusRestore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Never intercept Tab/Shift+Tab or OS/browser modifier combinations
      if (e.code === 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }

      const state = useGameStore.getState();

      // Non-conflicting Constellation shortcut: M
      if (e.code === 'KeyM') {
        e.preventDefault();
        if (state.viewMode === 'constellation') {
          state.closeConstellation();
        } else if (state.viewMode === 'lab') {
          state.openConstellation(state.activeTopicId, 'lab', 'lab-open-constellation');
        } else if (state.viewMode === 'syllabus-codex') {
          state.openConstellation(undefined, 'codex');
        } else if (state.viewMode === 'title') {
          state.openConstellation('B6', 'title', 'title-open-constellation');
        } else {
          state.openConstellation(undefined, 'island', 'hud-open-constellation');
        }
      } else if (e.code === 'KeyC' && state.viewMode === 'island') {
        e.preventDefault();
        state.openCodex('island', 'hud-open-codex');
      } else if (e.code === 'KeyV' && state.viewMode === 'island') {
        state.toggleCameraFirstPerson();
      } else if (e.code === 'Digit0' && state.viewMode === 'island') {
        state.setScannerLens('off');
      } else if (e.code === 'Digit1' && state.viewMode === 'island') {
        state.setScannerLens('biology');
      } else if (e.code === 'Digit2' && state.viewMode === 'island') {
        state.setScannerLens('chemistry');
      } else if (e.code === 'Digit3' && state.viewMode === 'island') {
        state.setScannerLens('physics');
      } else if (e.code === 'Digit4' && state.viewMode === 'island') {
        state.setScannerLens('synapse');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      {/* Storage Write Failure Recovery Alert */}
      <StorageStatusBanner />
      <TransactionBarrierDebugPanel />

      {/* Persistent 3D Veridian Bay World (with automatic Classroom 2D Fallback if WebGL fails) */}
      <IslandCanvas />

      {/* View Mode Overlays */}
      {viewMode === 'title' && <TitleScreen />}
      {viewMode === 'island' && <IslandHUD />}
      {viewMode === 'quest-dialog' && <QuestDialogModal />}
      {viewMode === 'lab' && <VirtualLabModal />}
      {viewMode === 'constellation' && <ConstellationModal />}
      {viewMode === 'syllabus-codex' && <SyllabusCodexModal />}

      {/* Live Toast Notifications */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed right-4 top-20 z-50 flex flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className="pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] items-start justify-between gap-2 rounded-xl border border-cyan-400/50 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                <div>
                  <div className="text-xs font-bold text-white">{t.title}</div>
                  <div className="mt-0.5 text-[11px] text-cyan-200">{t.subtitle}</div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(t.id)}
                className="cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
};

export default App;
