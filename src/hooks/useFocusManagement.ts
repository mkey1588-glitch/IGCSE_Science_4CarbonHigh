import { useEffect, type RefObject } from 'react';
import { useGameStore } from '../store/gameStore';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Restores or sets keyboard focus whenever `pendingFocusId` is scheduled on view transitions.
 */
export function useFocusRestore(): void {
  const pendingFocusId = useGameStore((s) => s.pendingFocusId);
  const viewMode = useGameStore((s) => s.viewMode);
  const clearPendingFocus = useGameStore((s) => s.clearPendingFocus);

  useEffect(() => {
    if (!pendingFocusId) return;
    const raf = window.requestAnimationFrame(() => {
      const escaped =
        typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(pendingFocusId)
          : pendingFocusId.replace(/"/g, '\\"');
      const target = document.querySelector<HTMLElement>(`[data-focus-id="${escaped}"]`);
      if (target) {
        target.scrollIntoView({ block: 'nearest' });
        target.focus({ preventScroll: true });
      }
      clearPendingFocus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pendingFocusId, viewMode, clearPendingFocus]);
}

/**
 * Keeps Tab and Shift+Tab inside an open modal dialog and closes cleanly on Escape.
 */
export function useDialogFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void
): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const root = containerRef.current;
      if (!root) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key !== 'Tab') return;

      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || !root.contains(active) || active === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (!active || !root.contains(active) || active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [containerRef, onClose]);
}
