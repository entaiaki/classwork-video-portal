# Classwork Video Portal · 班作品视频门户

## 放映簿 · Frame Index demo

![放映簿桌面预览](docs/frame-index-preview.webp)

在此分支运行 `npm run dev`，打开 [中文预览](http://127.0.0.1:7100/studio/) 或 [English preview](http://127.0.0.1:7100/studio/?lang=en)。预览使用同一份 `data/works.json` 和原样片，支持状态筛选、键盘播放和中英切换。旧主题仍可从 `index-cn.html?v=paper` 进入。

**Ticket**: CW-PORTAL-VIDEO-20261109-01  
**Phase**: video-only (website links reserved, not clickable)  
**Primary demo page**: `index-cn.html`  
**Current shell (R9 preview)**: four themes on the R8 scroll narrative — 纸面 / 几何 / 舞台 / 编辑. Motion (`--sheet` / `--lock`, reveal, pointer, cover-to-player) is kept and reinterpreted per theme. This branch is a comparison draft. **Do not merge it to `main`.** GitHub Pages publishes from `main/`, so a merge would go live before a theme is chosen.

### Theme previews

Switcher in the header. The choice is a query on the static page (no server routes):

| Theme | Query |
|---|---|
| 纸面 Paper | `?v=paper` (default) |
| 几何 Geometry | `?v=geometry` |
| 舞台 Stage | `?v=stage` |
| 编辑 Editorial | `?v=editorial` |

Filter and language stay in the URL: `?v=stage&f=playable` on `index-cn.html` or `index.html`. Editorial contrast is `c=dark` (default) or `c=light`.

```text
http://127.0.0.1:7100/index-cn.html?v=paper
http://127.0.0.1:7100/index-cn.html?v=geometry
http://127.0.0.1:7100/index-cn.html?v=stage
http://127.0.0.1:7100/index.html?v=editorial&c=light
```

Stage color is original ink-teal `#0e3436` (not a blue brand). Fonts are OFL faces served by Google Fonts (Syne, Plus Jakarta Sans, Oswald, Outfit, Fraunces, Noto Sans SC, Noto Serif SC, IBM Plex Mono).


## Open locally

### Recommended

```bash
npm run dev
```

Serves the folder on http://127.0.0.1:7100/ (`/` is the Chinese page). No build step.

```bash
python -m http.server 8765
```

Then open:

- Chinese: http://127.0.0.1:8765/index-cn.html
- English: http://127.0.0.1:8765/index.html

### file:// notes

You can open `index-cn.html` directly in a browser. Some browsers block `fetch("data/works.json")` under `file://`. If the page shows a load-failure message, use the http.server method above (this is the official smoke path).

## Data

The ten work sections are driven by `data/works.json`:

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

Public GitHub Pages, making the repo public, posting to class chat, or merging into a user main branch requires **user approval** and a separate dispatcher envelope. This folder is a box working copy only.

## Self-check

See `docs/self-check.md`.
