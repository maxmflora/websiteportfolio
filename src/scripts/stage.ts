/**
 * Home-page video stage.
 *
 * - One featured clip plays its full file; rail clips play tiny silent previews (or show posters).
 * - Clicking a rail clip swaps it with the featured one using a FLIP transition:
 *   both clips fly in a fixed overlay from where they were to where they're going,
 *   then drop into their new containers.
 * - prefers-reduced-motion: no autoplay on load, posters only, instant swaps.
 * - Auto-advance: when the featured clip ends, the next clip (in home.json order) swaps in and plays,
 *   looping back to the first after the last. Turn off with "autoAdvance": false in src/data/home.json.
 * - Fade-out: over the last "fadeOutMs" of the featured clip, the picture dims to black and the sound
 *   fades to silence. 0 turns it off.
 */

const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

export function initStage(): void {
  const stage = document.querySelector<HTMLElement>('[data-stage]');
  if (!stage) return;

  const mount = stage.querySelector<HTMLElement>('[data-feature-mount]')!;
  const caption = stage.querySelector<HTMLElement>('[data-caption]')!;
  const captionTitle = stage.querySelector<HTMLAnchorElement>('[data-caption-title]')!;
  const playBtn = stage.querySelector<HTMLButtonElement>('[data-play]')!;
  const muteBtn = stage.querySelector<HTMLButtonElement>('[data-mute]')!;
  const muteText = stage.querySelector<HTMLElement>('[data-mute-text]')!;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const previewsEnabled = stage.dataset.previews === 'true' && !saveData;
  const autoAdvance = stage.dataset.autoAdvance === 'true';
  const duration = Number(stage.dataset.duration) || 650;
  const fadeOut = (Number(stage.dataset.fadeOut) || 0) / 1000; // seconds

  const allClips = Array.from(stage.querySelectorAll<HTMLElement>('.clip'));
  const order = allClips.map((c) => c.dataset.clip!); // data-file order, used by auto-advance

  let muted = true;
  let busy = false;

  const featured = () => mount.querySelector<HTMLElement>('.clip')!;
  const isFeatured = (clip: HTMLElement) => clip.classList.contains('is-featured');
  const preview = (clip: HTMLElement) => clip.querySelector<HTMLVideoElement>('.clip__preview')!;

  /* ---------------- Full-length video (featured only) ---------------- */

  function fullVideo(clip: HTMLElement): HTMLVideoElement {
    let video = clip.querySelector<HTMLVideoElement>('.clip__full');
    if (!video) {
      video = document.createElement('video');
      video.className = 'clip__full';
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.poster = preview(clip).poster;
      for (const [type, src] of [
        ['video/webm', clip.dataset.fullWebm],
        ['video/mp4', clip.dataset.fullMp4],
      ]) {
        if (!src) continue;
        const source = document.createElement('source');
        source.type = type!;
        source.src = src;
        video.append(source);
      }
      preview(clip).after(video);
    }
    if (!video.dataset.wired) {
      video.dataset.wired = 'true';
      video.loop = !autoAdvance;
      video.addEventListener('playing', () => {
        clip.classList.add('is-full-ready');
        preview(clip).pause(); // no need to decode two videos once the real one is up
      });
      video.addEventListener('play', () => {
        if (!isFeatured(clip)) return;
        setPausedUI(false);
        startFade(video);
      });
      video.addEventListener('pause', () => isFeatured(clip) && setPausedUI(true));
      video.addEventListener('ended', () => {
        if (autoAdvance && isFeatured(clip)) advance();
      });
    }
    return video;
  }

  function playFeatured(clip: HTMLElement): void {
    const video = fullVideo(clip);
    video.muted = muted;
    video.play().catch(() => {
      // Sound blocked (or autoplay blocked entirely): fall back to muted, then give up quietly.
      if (!video.muted) {
        setMuted(true);
        video.play().catch(() => setPausedUI(true));
      } else {
        setPausedUI(true);
      }
    });
  }

  /* ---------------- End-of-clip fade ---------------- */

  // How far through the fade a video is: 1 = full picture and sound, 0 = black and silent.
  function fadeLevel(video: HTMLVideoElement): number {
    if (!fadeOut || !Number.isFinite(video.duration)) return 1;
    const remaining = video.duration - video.currentTime;
    return Math.min(1, Math.max(0, remaining / fadeOut));
  }

  function applyFade(video: HTMLVideoElement, level: number): void {
    video.style.filter = level < 1 ? `brightness(${level})` : '';
    video.volume = level; // ignored on iPhone, where only the picture fades
  }

  function resetFade(video: HTMLVideoElement | null): void {
    if (video) applyFade(video, 1);
  }

  // Runs every frame while the featured video plays, so the fade is smooth.
  function startFade(video: HTMLVideoElement): void {
    if (!fadeOut || video.dataset.fading) return;
    video.dataset.fading = 'true';
    const tick = () => {
      const clip = video.closest<HTMLElement>('.clip');
      if (video.paused || !clip || !isFeatured(clip)) {
        delete video.dataset.fading;
        if (!video.ended) applyFade(video, fadeLevel(video)); // e.g. scrubbed back, then paused
        return;
      }
      applyFade(video, fadeLevel(video));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------- Rail previews ---------------- */

  const visible = new WeakSet<HTMLElement>();

  function syncPreview(clip: HTMLElement): void {
    const video = preview(clip);
    const shouldPlay = previewsEnabled && !reducedMotion.matches && !isFeatured(clip) && visible.has(clip);
    if (shouldPlay) {
      if (video.preload === 'none') video.preload = 'auto';
      video.play().catch(() => {});
    } else if (!isFeatured(clip) || clip.classList.contains('is-full-ready')) {
      video.pause();
    }
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const clip = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(clip);
        else visible.delete(clip);
        syncPreview(clip);
      }
    },
    { threshold: 0.25 },
  );
  allClips.forEach((clip) => io.observe(clip));

  /* ---------------- Controls ---------------- */

  function setPausedUI(paused: boolean): void {
    playBtn.dataset.paused = String(paused);
    playBtn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
  }

  function setMuted(next: boolean): void {
    muted = next;
    const video = featured().querySelector<HTMLVideoElement>('.clip__full');
    if (video) video.muted = muted;
    muteBtn.dataset.muted = String(muted);
    muteText.textContent = muted ? 'Unmute' : 'Mute';
  }

  playBtn.addEventListener('click', () => {
    const clip = featured();
    const video = fullVideo(clip);
    if (video.paused) playFeatured(clip);
    else video.pause();
  });

  muteBtn.addEventListener('click', () => {
    setMuted(!muted);
    const video = fullVideo(featured());
    if (!muted && video.paused) playFeatured(featured());
  });

  /* ---------------- Swap (FLIP) ---------------- */

  function setCaption(clip: HTMLElement): void {
    const apply = () => {
      captionTitle.textContent = clip.dataset.title ?? '';
      if (clip.dataset.page) captionTitle.href = clip.dataset.page;
      caption.classList.remove('is-changing');
    };
    if (reducedMotion.matches) return apply();
    caption.classList.add('is-changing');
    window.setTimeout(apply, Math.min(300, duration / 2));
  }

  function promote(clip: HTMLElement): void {
    clip.classList.add('is-featured');
    clip.querySelector<HTMLButtonElement>('.clip__select')!.hidden = true;
  }

  function demote(clip: HTMLElement): void {
    clip.classList.remove('is-featured', 'is-full-ready');
    const video = clip.querySelector<HTMLVideoElement>('.clip__full');
    video?.pause();
    resetFade(video);
    clip.querySelector<HTMLButtonElement>('.clip__select')!.hidden = false;
  }

  function swap(target: HTMLElement, { moveFocus = true } = {}): void {
    if (busy || isFeatured(target)) return;
    const current = featured();

    // The rail always lists the non-featured clips in home.json order, so work out which clip
    // belongs in each slot once the target is featured; only clips whose slot changes move.
    const slots = Array.from(stage!.querySelectorAll<HTMLElement>('.rail__slot'));
    const railOrder = order
      .filter((id) => id !== target.dataset.clip)
      .map((id) => allClips.find((c) => c.dataset.clip === id)!);
    const movers = railOrder
      .map((clip, i) => ({ clip, slot: slots[i] }))
      .filter(({ clip, slot }) => clip.parentElement !== slot);

    // FIRST: where things are now
    const fromTarget = target.getBoundingClientRect();
    const fromMovers = movers.map(({ clip }) => clip.getBoundingClientRect());
    // LAST: where they will end up (containers are sized independently of their content)
    const toTarget = mount.getBoundingClientRect();
    const toMovers = movers.map(({ slot }) => slot.getBoundingClientRect());

    demote(current);
    promote(target);
    setCaption(target);
    playFeatured(target);
    syncPreview(current);

    const land = () => {
      mount.append(target);
      railOrder.forEach((clip, i) => slots[i].append(clip));
      for (const el of [target, ...movers.map((m) => m.clip)]) el.removeAttribute('style');
      syncPreview(current);
      if (moveFocus) current.querySelector<HTMLButtonElement>('.clip__select')?.focus({ preventScroll: true });
      busy = false;
    };

    if (reducedMotion.matches || typeof target.animate !== 'function') {
      land();
      return;
    }

    busy = true;
    const flight = document.createElement('div');
    flight.className = 'stage-flight';
    document.body.append(flight);

    const fly = (el: HTMLElement, from: DOMRect, to: DOMRect) => {
      Object.assign(el.style, {
        left: `${to.left}px`,
        top: `${to.top}px`,
        width: `${to.width}px`,
        height: `${to.height}px`,
      });
      flight.append(el);
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      const sx = from.width / to.width;
      const sy = from.height / to.height;
      return el.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }],
        { duration, easing: EASE },
      ).finished;
    };

    Promise.all([
      fly(target, fromTarget, toTarget),
      ...movers.map(({ clip }, i) => fly(clip, fromMovers[i], toMovers[i])),
    ])
      .catch(() => {})
      .finally(() => {
        land();
        flight.remove();
      });
  }

  function advance(): void {
    const index = order.indexOf(featured().dataset.clip!);
    const nextId = order[(index + 1) % order.length];
    const next = stage!.querySelector<HTMLElement>(`.clip[data-clip="${nextId}"]`);
    if (next) swap(next, { moveFocus: false });
  }

  stage.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('.clip__select');
    const clip = button?.closest<HTMLElement>('.clip');
    if (clip) swap(clip);
  });

  /* ---------------- Start ---------------- */

  const first = featured();
  setMuted(true);
  fullVideo(first);
  if (reducedMotion.matches) {
    setPausedUI(true);
  } else {
    playFeatured(first);
  }
}
