#!/bin/sh
# Writes the two MP3 recordings as plain WAV into native/baked/sound, because
# the app has no MP3 decoder. The other recordings are WAV already and are read
# from public/audio. Needs only what comes with a Mac:
#   sh native/tools/bake-sound.sh
set -e
cd "$(dirname "$0")/../.."
mkdir -p native/baked/sound
for name in crash borca; do
  /usr/bin/afconvert -f WAVE -d LEI16 "public/audio/$name.mp3" "native/baked/sound/$name.wav"
done
ls -l native/baked/sound
