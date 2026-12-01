# Self-hosted fonts

The long-scroll homepage and work interiors load typography from this folder. Pages must not request `fonts.googleapis.com`, `fonts.gstatic.com`, jsDelivr, or cdnjs for fonts. System stacks in CSS remain as fallback.

These files were prepared once on the implementer's machine with `fonttools` / `pyftsubset`. That toolchain is **not** part of this repository; the site stays plain static HTML/CSS/JS.

## Faces

| Family | Files | Weights / style | Form | Source |
|---|---|---|---|---|
| Fraunces | `Fraunces-variable.woff2` | 100–900, optical size | official variable, converted to woff2 | [google/fonts OFL tree](https://github.com/google/fonts/tree/main/ofl/fraunces) (Undercase Type) |
| Plus Jakarta Sans | `PlusJakartaSans-variable.woff2` | 200–800 | official variable, converted to woff2 | [google/fonts OFL tree](https://github.com/google/fonts/tree/main/ofl/plusjakartasans) (Tokotype) |
| IBM Plex Mono | `IBMPlexMono-Regular.woff2`, `IBMPlexMono-Medium.woff2`, `IBMPlexMono-Italic.woff2` | 400, 500, italic 400 | official woff2 | [IBM/plex](https://github.com/IBM/plex) |
| Syne | `Syne-variable.woff2` | 400–800 | official variable, converted to woff2 | [google/fonts OFL tree](https://github.com/google/fonts/tree/main/ofl/syne) |
| Oswald | `Oswald-variable.woff2` | 200–700 | official variable, converted to woff2 | [google/fonts OFL tree](https://github.com/google/fonts/tree/main/ofl/oswald) |
| Outfit | `Outfit-variable.woff2` | 100–900 | official variable, converted to woff2 | [google/fonts OFL tree](https://github.com/google/fonts/tree/main/ofl/outfit) |
| Noto Sans SC | `NotoSansSC-*-subset.woff2` | 400, 500, 700, 900 | **subset** of official SC OTF | [notofonts/noto-cjk](https://github.com/notofonts/noto-cjk) `Sans/SubsetOTF/SC` |
| Noto Serif SC | `NotoSerifSC-*-subset.woff2` | 600, 700 | **subset** of official SC OTF | [notofonts/noto-cjk](https://github.com/notofonts/noto-cjk) `Serif/SubsetOTF/SC` |

Noto SC subsets include the Chinese characters, CJK punctuation, and digits used by this portal's HTML, JSON catalogs, and scripts — not the full CJK packages.

The glyph list used for the current subsets is `licenses/noto-subset-charset.txt`.

## Licenses

All of the faces above are released under the SIL Open Font License. Copies of the official license texts are in `licenses/`.
