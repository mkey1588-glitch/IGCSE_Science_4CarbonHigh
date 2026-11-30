import React, { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';
import { IslandCanvas } from './components/world/IslandCanvas';
import { TitleScreen } from './components/hud/TitleScreen';
import { IslandHUD } from './components/hud/IslandHUD';
import { QuestDialogModal } from './components/quests/QuestDialogModal';
import { VirtualLabModal } from './components/labs/VirtualLabModal';
import { ConstellationModal } from './components/constellation/ConstellationModal';
import { SyllabusCodexModal } from './components/codex/SyllabusCodexModal';
import { useGameStore } from './store/gameStore';

export const App: React.FC = () => {
  const viewMode = useGameStore((s) => s.viewMode);
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const state = useGameStore.getState();

      if (e.code === 'Tab') {
        e.preventDefault();
        if (state.viewMode === 'constellation') {
          state.setViewMode('island');
        } else if (state.viewMode !== 'title') {
          state.openConstellation();
        }
      } else if (e.code === 'KeyC' && state.viewMode === 'island') {
        state.setViewMode('syllabus-codex');
      } else if (e.code === 'KeyV' && state.viewMode === 'island') {
        state.toggleCameraFirstPerson();
      } else if (e.code === 'Escape' && state.viewMode !== 'island' && state.viewMode !== 'title') {
        state.setViewMode('island');
      } else if (state.viewMode === 'island') {
        if (e.code === 'Digit0') state.setScannerLens('off');
        if (e.code === 'Digit1') state.setScannerLens('biology');
        if (e.code === 'Digit2') state.setScannerLens('chemistry');
        if (e.code === 'Digit3') state.setScannerLens('physics');
        if (e.code === 'Digit4') state.setScannerLens('synapse');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      {/* Persistent 3D Veridian Bay World */}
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
              className="pointer-events-auto flex w-80 items-start justify-between gap-2 rounded-xl border border-cyan-400/50 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <div>
                  <div className="text-xs font-bold text-white">{t.title}</div>
                  <div className="mt-0.5 text-[11px] text-cyan-200">{t.subtitle}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
};

export default App;
