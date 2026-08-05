# evangelia

*[Leia em português](README.pt-BR.md)*

Turns a Bible verse into a vertical video: nature footage, calm music, Portuguese narration, and captions that light up word by word. Output is 1080x1920, 30fps, H.264.

## Quick start

Needs Node 18 or newer and ffmpeg.

```bash
npm install
npm run tui
```

Type a reference and press enter. No API key is required for the first video.

![The studio screen of the terminal interface](screenshot.png)

Three screens, cycled with `ctrl+b`: studio, library and environment. The environment screen edits `.env` for you, and everything in it is optional.

## CLI

```bash
npm run gen -- --lookup "Rm 11.33-36"
npm run gen -- --lookup "Mateus 26:39" --theme fe
npm run gen -- --text "..." --reference "Salmos 94:18"
```

The theme steers the footage and music search, not the verse.

Videos land in `out/`. Every render is recorded in `data/library.db` with its caption and publication status.

## Licensing

Public domain Bible translations only, and music restricted to CC0 or CC-BY. Credits land beside each video in `out/`.

## Tests

```bash
npm test
npm run build
```
