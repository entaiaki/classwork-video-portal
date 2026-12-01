# 长卷首页 · 课作门户

**Phase**: video-only (website links reserved, not clickable)  
**This branch** is a long-scroll homepage preview of the classwork portal. It is **not** Frame Index, and it does not use a `studio/` path. **Do not merge it to `main`.** Do not update GitHub Pages. Pages publishes from `main/`, so a merge would go live. If something goes wrong, revert to `1e1ac92d6404` — do not “align” this branch to current `main`.

## Pages

The homepage is a long scroll for **班作品视频 / Class group videos** only. A work interior reuses the four-theme browser (hero, reel, groups, All / Playable / Pending, 纸面 / 几何 / 舞台 / 编辑).

| Surface | Chinese | English |
|---|---|---|
| Long-scroll homepage | `index-cn.html` | `index.html` |
| 班作品视频 / Class group videos | `work-cn.html?w=class` | `work.html?w=class` |

班作品视频 keeps the ten slots in `data/works.json` (Taste sample + empty groups). Applied Psychology / Assignment Two is a separate assignment and is **not** part of this portal.

Language is the HTML file. Theme, work, and filter stay in the query, so they survive the trip between the homepage and a work: `work-cn.html?w=class&v=stage`. Editorial contrast is `c=dark` (default) or `c=light`.

| Theme | Query |
|---|---|
| 纸面 Paper | `v=paper` (default) |
| 几何 Geometry | `v=geometry` |
| 舞台 Stage | `v=stage` |
| 编辑 Editorial | `v=editorial` |

The field color is the existing ink-teal `#0e3436`. Fonts are **self-hosted** OFL faces in `assets/fonts/` (Fraunces, Plus Jakarta Sans, Noto Sans SC, Noto Serif SC, IBM Plex Mono, and the theme faces Syne, Oswald, Outfit). Pages must not request Google Fonts, jsDelivr, or cdnjs for typography. System stacks remain as fallback. See `assets/fonts/README.md`.

The portal mark is `assets/img/portal-mark.svg` (ink-teal compass). It is not a Frame Index wordmark.

## Open locally

No build step. From this folder:

```bash
npm run dev
```

Serves http://127.0.0.1:7100/ (`/` is the Chinese long-scroll homepage).

```bash
python -m http.server 8765
```

- Chinese homepage: http://127.0.0.1:8765/index-cn.html
- English homepage: http://127.0.0.1:8765/index.html
- Class videos, paper: http://127.0.0.1:8765/work-cn.html?w=class&v=paper
- English editorial, light: http://127.0.0.1:8765/work.html?w=class&v=editorial&c=light

Do not use the public Pages site to preview this branch. Do not use `file://` as the main verification path.

### file:// notes

Some browsers block `fetch` of the JSON catalogs under `file://`. If a work interior shows a load-failure message, use the http.server method above.

## Data

Class group slots are driven by `data/works.json`.

`works.json`:

- `meta.*` — course / term / instructor / note (placeholders OK)
- `groups[]` — exactly 10 slots (`slot` 1–10); `status`: `ready` | `empty` | `broken`
- `video.kind`: `file` (relative path) or `url` (https)
- `website_url`: **reserved only** this phase — UI shows grey 「网页入口，后续开放」 / “Website entry, coming later”, never a live outbound link

## Replace the sample mp4

1. Put the real file under `media/groups/gXX/your-video.mp4` (keep each file small; prefer &lt; 50MB; use Git LFS or hosted URL for large films).
2. Edit the matching group in `data/works.json`:

```json
"video": { "kind": "file", "src": "media/groups/g02/your-video.mp4" },
"status": "ready"
```

Or point to a hosted URL:

```json
"video": { "kind": "url", "src": "https://example.com/video.mp4" },
"status": "ready"
```

Do **not** put a `.md` path into `video.src`. The Taste card uses a portal-generated placeholder mp4; it references the kuaizengji/taste methodology in copy only.

## Taste sample

- Card: slot 1 / `g01` — 「Taste 试料组」
- File: `media/samples/sample-demo.mp4` (≤5s, silent, generated with ffmpeg)
- Copy states it is a portal-generated placeholder referencing kuaizengji/taste methodology

## HOOTL

Do not merge this preview into `main`, and do not change GitHub Pages, until the owner approves. Pages publishes from `main/`, so a merge would go live. Keep this line isolated from Frame Index on current `main`.

## Self-check

See `docs/self-check.md`.
