#!/bin/sh
# Pack the built game into "dist/Žuta Smena.app" with everything it reads.
# Bake the city, the pictures and the sounds first, see README.md.
set -eu
cd "$(dirname "$0")/.."
cargo build --release
app="dist/Žuta Smena.app"
inside="$app/Contents"
version=$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1)
rm -rf "$app"
mkdir -p "$inside/MacOS" "$inside/Resources"
binary="${CARGO_TARGET_DIR:-target}/release/zuta-smena-native"
strip -o "$inside/MacOS/zuta-smena" "$binary"
# On an APFS disk -c shares the files instead of copying them.
cp -Rc baked assets "$inside/Resources/"
data="$inside/Resources/baked/public"
mkdir -p "$data/map" "$data/audio" "$data/trams"
for file in roads.bg outline.bg levels.bg turns.bg terrain.bin README.txt; do
    cp "../public/map/$file" "$data/map/"
done
cp ../public/trams/network.bg ../public/trams/README.txt "$data/trams/"
for file in idle low mid high tyre; do cp "../public/audio/$file.wav" "$data/audio/"; done
cp ../public/audio/credits.txt "$data/audio/"
cp ../LICENSE.md ../LICENSE-ASSETS.txt ../LICENSING.md "$inside/Resources/"
cat > "$inside/Resources/CREDITS.txt" <<'TEXT'
Map data (c) OpenStreetMap contributors, Open Database License 1.0
https://www.openstreetmap.org/copyright
Sounds: see baked/public/audio/credits.txt
Built with Bevy and Rapier.
TEXT
# The icon, drawn from the game's mark in every size macOS wants.
icons=$(mktemp -d)
mkdir "$icons/icon.iconset"
(cd .. && node --input-type=module - "$icons/icon.iconset" <<'JS'
import sharp from 'sharp'
const mark = 'public/mark.svg'
for (const size of [16, 32, 128, 256, 512]) for (const twice of [1, 2]) {
  const n = size * twice
  await sharp(mark, { density: Math.min(2400, 72 * n / 32) }).resize(n, n, { fit: 'contain', background: '#0000' }).png()
    .toFile(`${process.argv[2]}/icon_${size}x${size}${twice > 1 ? '@2x' : ''}.png`)
}
JS
)
iconutil -c icns "$icons/icon.iconset" -o "$inside/Resources/icon.icns"
rm -r "$icons"
cat > "$inside/Info.plist" <<TEXT
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
    <key>CFBundleName</key><string>Žuta Smena</string>
    <key>CFBundleDisplayName</key><string>Žuta Smena</string>
    <key>CFBundleIdentifier</key><string>game.zutasmena.mac</string>
    <key>CFBundleExecutable</key><string>zuta-smena</string>
    <key>CFBundleIconFile</key><string>icon</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleShortVersionString</key><string>$version</string>
    <key>CFBundleVersion</key><string>$version</string>
    <key>LSMinimumSystemVersion</key><string>13.0</string>
    <key>LSApplicationCategoryType</key><string>public.app-category.games</string>
    <key>NSHighResolutionCapable</key><true/>
</dict></plist>
TEXT
# Signed for this Mac only. Giving it to others needs an Apple developer account.
codesign --force --sign - "$app"
du -sh "$app"
