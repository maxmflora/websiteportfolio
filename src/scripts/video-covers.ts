/**
 * YouTube clips with our own cover image (a `cover` in the project's JSON).
 *
 * The cover is a plain link to YouTube. With JavaScript, clicking it loads the player here instead.
 * The cover stays on top until the video is really playing, and comes back when the clip ends,
 * so YouTube's own thumbnail and suggestions stay out of sight.
 */
const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';
const ENDED = 0;
const PLAYING = 1;
// If the browser blocks autoplay (some phones), uncover the player so it can be tapped directly.
const GIVE_UP_MS = 5000;

export function initVideoCovers(): void {
  document.querySelectorAll<HTMLAnchorElement>('[data-video-cover]').forEach((cover) => {
    cover.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // open YouTube in a new tab
      event.preventDefault();
      if (!cover.classList.contains('is-loading')) play(cover);
    });
  });
}

function play(cover: HTMLAnchorElement): void {
  const iframe = document.createElement('iframe');
  iframe.title = cover.dataset.title ?? '';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  iframe.src = `${cover.dataset.src}&autoplay=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;

  let hasPlayed = false;

  const uncover = () => {
    if (cover.hidden) return;
    const hadFocus = document.activeElement === cover;
    cover.hidden = true;
    cover.classList.remove('is-loading');
    if (hadFocus) iframe.focus();
  };

  const reset = () => {
    const hadFocus = document.activeElement === iframe;
    window.removeEventListener('message', onMessage);
    cover.hidden = false;
    iframe.remove();
    if (hadFocus) cover.focus({ preventScroll: true });
  };

  const onMessage = (event: MessageEvent) => {
    if (event.origin !== PLAYER_ORIGIN || event.source !== iframe.contentWindow) return;
    let data;
    try {
      data = JSON.parse(event.data);
    } catch {
      return;
    }
    const state = data.event === 'onStateChange' ? data.info : data.info?.playerState;
    if (state === PLAYING) {
      hasPlayed = true;
      uncover();
    } else if (state === ENDED && hasPlayed) {
      reset();
    }
  };
  window.addEventListener('message', onMessage);

  iframe.addEventListener('load', () => {
    // Ask the player to report its state.
    iframe.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), PLAYER_ORIGIN);
    window.setTimeout(uncover, GIVE_UP_MS);
  });

  cover.classList.add('is-loading');
  cover.before(iframe);
}
