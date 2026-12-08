/**
 * Branded Content list: hover (or keyboard focus) a project to see a preview of its page.
 *
 * - Only runs on devices with a real hovering pointer. On touch screens nothing is created
 *   and no preview images are downloaded; the rows are plain links.
 * - The preview follows the cursor with a little lag, and always sits above or below the
 *   hovered row so it never covers that title.
 * - With reduced motion on, the preview stays in a fixed corner (see CSS) and swaps instantly.
 */
export function initWorkList(): void {
  const list = document.querySelector<HTMLElement>('[data-work-list]');
  const preview = document.querySelector<HTMLElement>('[data-work-preview]');
  if (!list || !preview) return;

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!canHover.matches) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const rows = Array.from(list.querySelectorAll<HTMLAnchorElement>('.work-row'));

  // One <img> per project, stacked, so swapping is a crossfade with nothing to load.
  const frame = document.createElement('div');
  frame.className = 'work-preview__frame';
  const images = new Map<HTMLAnchorElement, HTMLImageElement>();
  for (const row of rows) {
    const src = row.dataset.preview;
    if (!src) continue;
    const img = document.createElement('img');
    img.alt = row.dataset.previewAlt ?? '';
    img.decoding = 'async';
    img.addEventListener('error', () => images.delete(row), { once: true });
    images.set(row, img);
    frame.append(img);
  }
  preview.append(frame);
  preview.hidden = false;

  // Preload after the page has loaded so the first hover is never blank.
  const preload = () => {
    for (const [row, img] of images) img.src = row.dataset.preview!;
  };
  if (document.readyState === 'complete') preload();
  else window.addEventListener('load', preload, { once: true });

  const GAP = 20; // space between the preview and the hovered row / cursor
  const EDGE = 12; // keep this far from the window edges
  let current: HTMLAnchorElement | null = null;
  let pointer = { x: 0, y: 0 };
  let pos = { x: 0, y: 0 };
  let target = { x: 0, y: 0 };
  let raf = 0;
  let placed = false;

  function show(row: HTMLAnchorElement): void {
    if (row === current) return;
    current?.classList.remove('is-current');
    current = row;
    row.classList.add('is-current');
    list!.classList.add('is-active');

    const img = images.get(row);
    for (const other of images.values()) other.classList.toggle('is-shown', other === img);
    preview!.classList.toggle('is-visible', Boolean(img));
  }

  function hide(): void {
    current?.classList.remove('is-current');
    current = null;
    list!.classList.remove('is-active');
    preview!.classList.remove('is-visible');
    placed = false;
  }

  /** Where the preview should sit for this pointer position, without overlapping the row. */
  function targetFor(row: HTMLAnchorElement, x: number, y: number): { x: number; y: number } {
    const w = preview!.offsetWidth;
    const h = preview!.offsetHeight;
    const r = row.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const left = Math.min(Math.max(x + GAP, EDGE), vw - w - EDGE);
    const above = Math.min(y - h - GAP, r.top - h - GAP / 2);
    const below = Math.max(y + GAP, r.bottom + GAP / 2);
    const fitsAbove = above >= EDGE;
    const fitsBelow = below + h <= vh - EDGE;
    // Prefer the side with more room; fall back to whichever fits.
    const roomAbove = r.top;
    const roomBelow = vh - r.bottom;
    let top: number;
    if (fitsAbove && (!fitsBelow || roomAbove >= roomBelow)) top = above;
    else if (fitsBelow) top = below;
    else top = roomAbove >= roomBelow ? EDGE : vh - h - EDGE;
    return { x: left, y: top };
  }

  function tick(): void {
    const ease = 0.18;
    pos.x += (target.x - pos.x) * ease;
    pos.y += (target.y - pos.y) * ease;
    preview!.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
    raf = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.3 ? requestAnimationFrame(tick) : 0;
  }

  function moveTo(row: HTMLAnchorElement, x: number, y: number): void {
    if (reducedMotion.matches) return; // CSS pins it in place
    target = targetFor(row, x, y);
    if (!placed) {
      // First appearance: start in place (the fade and scale do the entrance), no slide in from elsewhere.
      pos = { ...target };
      placed = true;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  for (const row of rows) {
    row.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer = { x: e.clientX, y: e.clientY };
      show(row);
      moveTo(row, pointer.x, pointer.y);
    });
    row.addEventListener('focus', () => {
      if (!row.matches(':focus-visible')) return;
      const r = row.getBoundingClientRect();
      const title = row.querySelector('.work-row__title')!.getBoundingClientRect();
      show(row);
      moveTo(row, title.right, r.top + r.height / 2);
    });
    row.addEventListener('blur', () => {
      if (current === row) hide();
    });
  }

  list.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !current) return;
    pointer = { x: e.clientX, y: e.clientY };
    moveTo(current, pointer.x, pointer.y);
  });
  list.addEventListener('pointerleave', hide);
  window.addEventListener('scroll', () => current && moveTo(current, pointer.x, pointer.y), { passive: true });
  // Leaving the page for a project and coming back (bfcache) should not leave a preview stuck on.
  window.addEventListener('pageshow', hide);
}
