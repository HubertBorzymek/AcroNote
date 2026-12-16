import { useRef } from 'react';
import type { Modifier } from '@dnd-kit/core';

/** Long press (about half a second) without moving the finger; a following click is swallowed. */
export function useLongPress(onLongPress: (key: string) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const cancel = () => { clearTimeout(timer.current); start.current = null; };
  return {
    handlers: (key: string) => ({
      onPointerDown: (event: React.PointerEvent) => { fired.current = false; start.current = { x: event.clientX, y: event.clientY }; clearTimeout(timer.current); timer.current = setTimeout(() => { fired.current = true; navigator.vibrate?.(15); onLongPress(key); }, 500); },
      onPointerMove: (event: React.PointerEvent) => { if (start.current && Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 10) cancel(); },
      onPointerUp: cancel, onPointerLeave: cancel, onPointerCancel: cancel,
      onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
    }),
    /** True once after a long press: the click that ends it must not also act as a tap. */
    consumed: () => { const value = fired.current; fired.current = false; return value; },
  };
}

/** Items move only up and down, inside their own list. */
export const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/** Polish messages for screen readers while dragging. */
export const dragAccessibility = {
  screenReaderInstructions: { draggable: 'Aby przenieść pozycję, naciśnij spację lub Enter. Strzałkami w górę i w dół wybierzesz nowe miejsce, spacją lub Enterem je zatwierdzisz, a klawiszem Escape anulujesz.' },
  announcements: {
    onDragStart: () => 'Podniesiono pozycję.',
    onDragOver: ({ over }: { over: unknown }) => over ? 'Pozycja nad nowym miejscem.' : 'Pozycja poza listą.',
    onDragEnd: ({ over }: { over: unknown }) => over ? 'Pozycja przeniesiona.' : 'Pozycja wróciła na swoje miejsce.',
    onDragCancel: () => 'Przenoszenie anulowane.',
  },
};

/** Drag and drop: the item at `from` lands at `to`, the rest keeps its order. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved!);
  return next;
}

/** "1 pozycję", "3 pozycje", "5 pozycji" (as the object of a sentence). */
export function positionsLabel(count: number) {
  const lastTwoDigits = count % 100; const lastDigit = count % 10;
  if (count === 1) return '1 pozycję';
  if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwoDigits >= 12 && lastTwoDigits <= 14)) return `${count} pozycje`;
  return `${count} pozycji`;
}
