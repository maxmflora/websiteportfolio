# Max Flora | Creative Producer

Portfolio site. Built with Astro and plain CSS. The output is static, so it deploys anywhere.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/ (regenerates the Branded Content previews first)
npx playwright install chromium   # one time per machine, for `npm run previews`
```

**Deploy:** every push to the default branch publishes the site to GitHub Pages at https://maxmflora.github.io/websiteportfolio/ (workflow: `.github/workflows/deploy.yml`; progress shows in the repo's Actions tab). Because Pages serves the site from `/websiteportfolio/`, always write site paths starting with `/` (like `/media/…` or `/about`) in code and data; they get that prefix automatically when built for Pages, through `withBase()` in `src/lib/url.ts`.

Vercel or Netlify also work: connect the repo, build command `npm run build`, output folder `dist`.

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
| Branded Content projects (titles, clients, videos, descriptions, order) | `src/data/branded-content.json` |
| Personal Projects (same format as Branded Content) | `src/data/personal-projects.json` |
| List page and project page templates (shared by both sections) | `src/components/WorkList.astro`, `src/components/ProjectPage.astro` |
| Hover-preview logic for the list | `src/scripts/work-list.ts` |
| Hover-preview screenshots (generated) | `public/previews/` |
| About page (copy and photos) | `src/pages/about.astro` |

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

The five home-page slugs are:

1. `og-spice-arizona`: OG Spice Guy, Arizona episode, loading chilis (plays first)
2. `talk-with-turek-comedian`: Talk with Turek, comedian episode
3. `tech-transfer-preview`: Tech Transfer preview
4. `the-matinee`: The Matinee
5. `einstein-suite-aaron-ames`: The Einstein Suite, Aaron Ames trailer

(`einsteins-suite-trailer` is no longer on the home page but is still used by The Einstein Suite project page.)

**Changing order or titles:** reorder or edit the `clips` array in `home.json`. The first clip in the list is the one that autoplays on load; auto-play goes down the list, and the side column always shows the other clips in list order. `title` shows under the featured video and on thumbnail hover. `page` is where that title links (a project page path such as `/branded-content/tech-transfer-caltech`).

**Adding a clip:** add a new folder and a new entry in `clips`. The rail fits four thumbnails on a laptop screen (five clips in all, counting the featured one). More than that and it will want a redesign.

## Swapping in the stills

Replace `public/media/mojo-man-poster.jpg` and `public/media/banjo.jpg` (keep the names, or update `stills` in `home.json`). Then update each still's `width`/`height` to the real pixel size so the page doesn't jump while loading, and check the `alt` text. Around 1000px on the long edge is plenty. Both are cropped to 3:4 in the rail.

## Other settings in `home.json`

- `stage.autoAdvance`: `true` (current setting) makes the featured clip hand off to the next one when it ends, looping back to the first after the last. `false` makes each clip loop until a visitor picks another.
- `stage.fadeOutMs`: how long the featured clip takes to fade to black (picture and sound) at its end. `2000` = 2 seconds; `0` turns the fade off.
- `stage.thumbnailPreviews`: `false` shows still posters in the rail instead of looping previews (lighter page).
- `stage.transitionMs`: speed of the swap animation (default 650).
- `site.url`: set this to the real domain before launch. Social share links use it.

To regenerate the placeholder media (for example, after deleting it by accident), run `npm run placeholders`.

---

## Branded Content and Personal Projects

Both sections work the same way. Everything below about Branded Content also applies to `/personal-projects`, whose projects live in `src/data/personal-projects.json`.

`/branded-content` is a list of project titles. On a computer, hovering (or tabbing to) a title shows a screenshot of the top of that project's page and dims the other rows. On phones and tablets it's just the list, and no preview images are downloaded. Each title links to `/branded-content/<slug>`, built from one shared template.

**Adding, editing or reordering projects:** everything is in `src/data/branded-content.json`. The list shows projects in the order they appear in the file, and Previous / Next on the project pages follow the same order. Each entry:

```json
{
  "slug": "og-spice-guy-high-quality-organics",
  "title": "OG Spice Guy",
  "client": "High Quality Organics",
  "previewImage": "/previews/og-spice-guy-high-quality-organics.jpg",
  "fullVideo": { "type": "youtube", "id": "PLACEHOLDER", "start": 0, "end": null },
  "description": "Placeholder"
}
```

- `slug` is the page address. Use lowercase words joined by hyphens. Keep `previewImage` as `/previews/<slug>.jpg`.
- `client` can be `null` to show the title only.
- `fullVideo` is either a YouTube video (`"type": "youtube"`, the video ID from the URL, and optional `start` / `end` in seconds) or a self-hosted file (`{ "type": "file", "mp4": "/media/…/full.mp4", "webm": "/media/…/full.webm", "poster": "/media/…/poster.jpg" }`). While `id` is `PLACEHOLDER`, the page shows a "Video coming soon" box.

**Writing a project page:** give the entry a `body` list. Its blocks render top to bottom under the title. Set `fullVideo` to `null` to skip the big video under the title (or keep a real one to show it there). Block types:

| Block | Example |
| --- | --- |
| Opening line, large type | `{ "type": "lede", "text": "…" }` |
| Paragraphs (link words with `[text](https://…)`) | `{ "type": "text", "paragraphs": ["…", "[I wrote this TikTok.](https://www.tiktok.com/…)"] }` |
| Section heading | `{ "type": "heading", "text": "On the Road" }` |
| Small caps line (genre, format), e.g. under a heading | `{ "type": "label", "text": "Horror, Feature" }` |
| Awards and festival list | `{ "type": "awards", "items": ["Quarterfinalist, ScreenCraft Horror Competition 2025"] }` |
| Instagram reel (ID from the reel's URL) | `{ "type": "instagram", "id": "C_YaYaaxF5z", "title": "Mojo Man on Instagram" }` |
| Images side by side (put files in `public/media/branded-content/<slug>/`) | `{ "type": "images", "items": [{ "src": "/media/…jpg", "alt": "…", "width": 858, "height": 482 }] }` |
| YouTube clip (times in seconds) | `{ "type": "youtube", "id": "BBDHvMHeijs", "start": 0, "end": 34, "title": "Episode title" }` |
| YouTube clip with your own cover image | Add `"cover": "/media/covers/og-spice-guy-1.jpg"` to the block above. Use a 16:9 image in `public/media/covers/`. YouTube loads on click, and the cover returns when the clip ends. |
| Self-hosted video file (with play controls) | `{ "type": "video", "mp4": "/media/…/full.mp4", "webm": "/media/…/full.webm", "poster": "/media/…/poster.jpg", "title": "…" }` |
| Row of links (add `"stack": true` for one larger link per line) | `{ "type": "links", "label": "Watch and listen", "items": [{ "label": "Spotify", "href": "https://…" }] }` |

Images: `width` and `height` are the file's real pixel size. Side-by-side images are scaled to the same height. `description` is used for search results and link previews on pages that have a `body`.

**Regenerating the hover previews:** run `npm run previews` after changing any project page. It starts the site in the background, screenshots the top of each project page at 1440×900 with the header and nav hidden (that's what `?preview=1` on a URL does), and saves 960×600 JPEGs to `public/previews/`. It also runs automatically before every `npm run build`. Commit the updated images. If Playwright's browser isn't installed (for example on Vercel or Netlify's build machines), the script says so and keeps the committed images, so the build still works.

---

## Behavior notes

- The featured clip autoplays **muted**, because browsers block autoplay with sound. The Unmute button turns sound on, and it stays on as you switch clips.
- Thumbnail previews only play while on screen, and never when the visitor has Data Saver on.
- With "reduce motion" turned on in the visitor's OS, nothing autoplays, the rail shows posters, and swaps are instant. Clicking a clip still plays it.
- Thumbnails are real buttons, so Tab + Enter swaps clips from the keyboard.
