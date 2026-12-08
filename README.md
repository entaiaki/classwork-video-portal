# Classwork Video Portal · 班作品视频门户

## Maya 作品放映室

[作品首页](https://entaiaki.github.io/classwork-video-portal/) · [English](https://entaiaki.github.io/classwork-video-portal/?lang=en) · [Cursor R10 旧版](https://entaiaki.github.io/classwork-video-portal/archive/cursor-r10/index-cn.html)

![作品放映室首页](docs/collection-preview.webp)

首页采用琥珀、珍珠白和梅紫渐变。点触玻璃胶片条、使用方向键或在手机封面上横滑，都可以切换作品。向下滚动进入作品目录。点击封面进入「放映簿」，可播放现场选段。目录支持中英文和作品直达链接。

| 作品 | 录像日期 | 选段 |
| --- | --- | --- |
| 从蚕到丝绸之路 / From Silkworm to Silk Road | 2026-11-27 | 2 |
| 押粮路上的义与利（按演示内容拟题） | 2026-11-20 | 2 |
| 述忆 | — | 7 |
| TEA:MATE | 2026-11-13 | 2 |
| 文明航程 | 2026-11-06 | 1 |
| 四境共生 | 2026-10-09 | 2 |
| TIANREN | 2026-09-18 | 2 |

`data/portfolio.json` 管理作品、日期、双语文字、各段视频与封面。《述忆》的章节沿用 `data/works.json`。媒体保存在 `media/works/`。GitHub Pages 从 `design/portfolio-screenings` 分支根目录发布。

[原放映簿](https://entaiaki.github.io/classwork-video-portal/studio/) 与 [作业二](https://entaiaki.github.io/classwork-video-portal/a2/) 均有独立地址。四套主题可从 `index-cn.html?v=paper` 或 `themes-en.html?v=paper` 访问。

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

- Chinese: http://127.0.0.1:8765/
- English: http://127.0.0.1:8765/?lang=en

### file:// notes

You can open `index-cn.html` directly in a browser. Some browsers block `fetch("data/works.json")` under `file://`. If the page shows a load-failure message, use the http.server method above (this is the official smoke path).

## Data

The ten slots in the previous screening room are driven by `data/works.json`:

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
