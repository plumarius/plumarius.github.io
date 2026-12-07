# plumarius.dev

The home page of [plumarius](https://github.com/plumarius), served by GitHub
Pages at https://plumarius.dev.

The feather in `index.html`, `feather.svg` and `favicon.svg` is drawn by code.
After changing `scripts/feather.mjs`, draw it again:

```
bun scripts/feather.mjs
```

Then draw the PNG images again: the preview for shared links (`og.png`), the
home screen icon (`apple-touch-icon.png`) and `favicon.ico`. This needs a
browser, which Playwright downloads once:

```
bunx playwright@1.52.0 install chromium
bun scripts/images.mjs
```

The fonts in `fonts/` are Instrument Serif and Sometype Mono, under the SIL
Open Font License (see `fonts/OFL-*.txt`).
