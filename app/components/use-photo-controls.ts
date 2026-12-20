import { useRef, type KeyboardEvent, type TouchEvent } from "react";

/** Share photo navigation without intercepting vertical scrolling or pinch zoom. */
export function usePhotoControls(move: (direction: number) => void) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart(event: TouchEvent) {
      const touch = event.touches[0];
      origin.current = event.touches.length === 1 && event.target instanceof HTMLImageElement
        ? { x: touch.clientX, y: touch.clientY }
        : null;
    },
    onTouchCancel() {
      origin.current = null;
    },
    onTouchEnd(event: TouchEvent) {
      const start = origin.current;
      origin.current = null;
      if (!start || event.touches.length || !event.changedTouches.length ||
          (window.visualViewport?.scale ?? 1) > 1) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.x;
      if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(end.clientY - start.y)) {
        if (event.cancelable) event.preventDefault();
        move(dx < 0 ? 1 : -1);
      }
    },
    onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    },
  };
}
