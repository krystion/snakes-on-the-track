#!/bin/sh
# Run by `npm run build` on GitHub Actions: assemble dist/, then play the game
# in headless Chromium and keep the screenshots and log in dist/proof.
set -eu

rm -rf dist
mkdir -p dist/proof
cp index.html favicon.svg .nojekyll LICENSE dist/
cp -r css js fonts dist/
if [ -f og.png ]; then cp og.png dist/; fi
if [ -f screenshot.png ]; then cp screenshot.png dist/; fi

if [ "${GAME_CHECK:-1}" = 1 ]; then
  npx playwright install --with-deps chromium || true
  python3 -m http.server 8080 --directory dist >/dev/null 2>&1 &
  SRV=$!
  sleep 1
  OUT=dist/proof node tests/shots.mjs || true
  kill "$SRV" || true
fi
ls -la dist dist/proof
