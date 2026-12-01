# Max Flora | Creative Producer

Portfolio site. Built with Astro and plain CSS. The output is static, so it deploys anywhere.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

**Deploy:** connect the repo to Vercel or Netlify. Both detect Astro automatically. If they ask, the build command is `npm run build` and the output folder is `dist`.

---

## Where everything lives

| What | Where |
| --- | --- |
| All home-page content (titles, video paths, still images, nav links, SEO text) | `src/data/home.json` |
| Video and image files | `public/media/` |
| Social share image (1200×630) | `public/og-image.jpg` |
| Video stage markup and styles | `src/components/Stage.astro` |
| Click-to-center swap logic | `src/scripts/stage.ts` |
| Colors, fonts, header and nav styles | `src/styles/global.css` |
| Inner pages (stubs for now) | `src/pages/*.astro` |

You shouldn't need to touch any component to swap content. Edit `home.json` and the files in `public/media/`.

---

## Swapping in the real clips

Every file in `public/media/` right now is a **placeholder** with "PLACEHOLDER" burned into it.

Each clip needs five files in its own folder:

```
public/media/og-spice-arizona/
  full.mp4       the clip that plays big in the center (H.264, with audio)
  full.webm      same, VP9 (smaller; browsers pick whichever they support)
  preview.mp4    silent loop for the thumbnail rail (~480px wide, whole clip by default)
  preview.webm   same, VP9
  poster.jpg     still frame shown before anything loads
```

You don't have to make these by hand. With `ffmpeg` installed, one command builds all five from your master file:

```bash
npm run encode -- path/to/arizona_master.mov og-spice-arizona
```

The arguments are: source file, folder name (slug), and optionally where the preview loop starts (in seconds) and how long it runs. Leave those off and the thumbnail loops the whole clip. The poster is grabbed from the preview start point; to grab it elsewhere, put `POSTER_AT=3` (seconds) in front of the command.

The four slugs are:

1. `og-spice-arizona`: OG Spice Guy, Arizona episode, loading chilis (plays first)
2. `talk-with-turek-comedian`: Talk with Turek, comedian episode
3. `einsteins-suite-trailer`: Einstein's Suite trailer
4. `og-spice-emmy`: OG Spice Guy on Max's Emmy

**Changing order or titles:** reorder or edit the `clips` array in `home.json`. The first clip in the list is the one that autoplays on load. `title` and `subtitle` show under the featured video and on thumbnail hover.

**Adding a clip:** add a new folder and a new entry in `clips`. The rail takes three thumbnails comfortably on a laptop screen. More than that and it will want a redesign.

## Swapping in the stills

Replace `public/media/mojo-man-poster.jpg` and `public/media/banjo.jpg` (keep the names, or update `stills` in `home.json`). Then update each still's `width`/`height` to the real pixel size so the page doesn't jump while loading, and check the `alt` text. Around 1000px on the long edge is plenty. Both are cropped to 3:4 in the rail.

## Other settings in `home.json`

- `stage.autoAdvance`: `true` makes the featured clip hand off to the next one when it ends, instead of looping. Off for now.
- `stage.thumbnailPreviews`: `false` shows still posters in the rail instead of looping previews (lighter page).
- `stage.transitionMs`: speed of the swap animation (default 650).
- `site.url`: set this to the real domain before launch. Social share links use it.

To regenerate the placeholder media (for example, after deleting it by accident), run `npm run placeholders`.

---

## Behavior notes

- The featured clip autoplays **muted**, because browsers block autoplay with sound. The Unmute button turns sound on, and it stays on as you switch clips.
- Thumbnail previews only play while on screen, and never when the visitor has Data Saver on.
- With "reduce motion" turned on in the visitor's OS, nothing autoplays, the rail shows posters, and swaps are instant. Clicking a clip still plays it.
- Thumbnails are real buttons, so Tab + Enter swaps clips from the keyboard.
