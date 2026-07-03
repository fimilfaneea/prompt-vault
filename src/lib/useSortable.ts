import { useEffect, useRef } from 'preact/hooks';
import Sortable from 'sortablejs';

/**
 * Attach SortableJS to a container. On drop, reads the new DOM order via the
 * `data-id` attribute of each item and calls `onReorder` with the id list.
 * One mechanism for both mouse and touch; a short press-delay on touch keeps
 * quick taps (select / copy) from being swallowed by drag.
 */
export function useSortable(
  onReorder: (orderedIds: string[]) => void,
  options: {
    handle?: string;
    direction?: 'horizontal' | 'vertical';
    group?: string;
    disabled?: boolean;
    /** CSS selector for child controls that must never initiate a drag. */
    filter?: string;
    /** Touch press-delay in ms before a drag starts (default 180). Use 0 when
     *  drag is handle-initiated and can't be confused with a tap/scroll. */
    delay?: number;
  } = {},
) {
  const ref = useRef<HTMLElement | null>(null);
  // Keep the latest callback without re-initialising Sortable each render.
  const cb = useRef(onReorder);
  cb.current = onReorder;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sortable = Sortable.create(el as HTMLElement, {
      animation: 150,
      handle: options.handle,
      direction: options.direction,
      group: options.group,
      disabled: options.disabled,
      // Exclude interactive controls (e.g. the card's edit button) from
      // starting a drag, and don't preventDefault on them so their click
      // still fires.
      filter: options.filter,
      preventOnFilter: false,
      // Press-delay on touch only: a quick tap copies/selects, a short
      // press-and-move reorders. (A mouse `delay` would swallow desktop
      // clicks, so it stays off — a plain click can't be mistaken for a drag.)
      // Handle-initiated lists pass delay: 0 for immediate dragging.
      delay: options.delay ?? 180,
      delayOnTouchOnly: true,
      touchStartThreshold: 6,
      ghostClass: 'drag-ghost',
      chosenClass: 'drag-chosen',
      onEnd: () => {
        const ids = Array.from(el.children)
          .map((c) => (c as HTMLElement).dataset.id)
          .filter((x): x is string => Boolean(x));
        cb.current(ids);
      },
    });
    return () => sortable.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    options.handle,
    options.direction,
    options.group,
    options.disabled,
    options.filter,
    options.delay,
  ]);

  return ref;
}
