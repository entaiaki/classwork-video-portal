# Classwork Video Portal · 班作品视频门户

## 放映簿 · Frame Index

[打开作品集](https://entaiaki.github.io/classwork-video-portal/) · [English](https://entaiaki.github.io/classwork-video-portal/studio/?lang=en)

![《述忆》放映页](docs/frame-index-preview.webp)

首期展示《述忆》课堂实录选辑，收录文化内核、从价值到产品、三段产品展示、商业价值和结语。每段 30 秒，合计 3 分 30 秒。点击播放后可从菜单跳到任一选段。展示清单来自 `data/works.json`，另外九个展位待提交。

本机运行 `npm run dev` 后打开 `http://127.0.0.1:7100/`。公共首页和 `studio/` 均进入放映簿，原四套主题仍可从 `index-cn.html?v=paper` 和 `themes-en.html?v=paper` 查看。独立作业预览在 `a2/`。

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

- Chinese: http://127.0.0.1:8765/studio/
- English: http://127.0.0.1:8765/studio/?lang=en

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

For chapter navigation in Frame Index, add `video.duration_seconds` and a time-ordered `video.chapters` list. Each item contains `start` in seconds plus `zh` and `en` labels. The original Taste test file remains under `media/samples/`.

## Self-check

See `docs/self-check.md`.
