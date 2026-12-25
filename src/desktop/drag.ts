type Move = (dx: number, dy: number) => void;

/** Follows a press on a handle. `start` gives what to do with each move, or nothing to let the press go. */
export function onDrag(handle: HTMLElement, start: (event: PointerEvent) => Move | undefined) {
  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || (event.target as Element).closest('a, button')) return;
    const move = start(event);
    if (!move) return;
    const { clientX: x, clientY: y, pointerId } = event;
    // Keep receiving the moves when a quick gesture leaves the handle.
    handle.setPointerCapture(pointerId);
    const follow = (next: PointerEvent) => next.pointerId === pointerId && move(next.clientX - x, next.clientY - y);
    const stop = (last: PointerEvent) => {
      if (last.pointerId !== pointerId) return;
      handle.removeEventListener('pointermove', follow);
      handle.removeEventListener('pointerup', stop);
      handle.removeEventListener('pointercancel', stop);
    };
    handle.addEventListener('pointermove', follow);
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
  });
}

/** What must stay on the desk for a window to be caught again */
export const REACH = 60;
export const TITLE_BAR = 26;

/** Lets a window go partly off the desk, but never where its title bar cannot be reached. */
export const reachable = (x: number, y: number, width: number, desk: HTMLElement): [x: number, y: number] => [
  Math.max(REACH - width, Math.min(x, desk.clientWidth - REACH)),
  Math.max(0, Math.min(y, desk.clientHeight - TITLE_BAR)),
];
