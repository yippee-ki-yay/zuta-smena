#!/bin/sh
# Writes the two MP3 recordings as plain WAV into native/baked/sound, because
# the app has no MP3 decoder. The other recordings are WAV already and are read
# from public/audio. Needs only what comes with a Mac, or ffmpeg elsewhere:
#   sh native/tools/bake-sound.sh
set -e
cd "$(dirname "$0")/../.."
mkdir -p native/baked/sound
for name in crash borca; do
  if [ -x /usr/bin/afconvert ]; then
    /usr/bin/afconvert -f WAVE -d LEI16 "public/audio/$name.mp3" "native/baked/sound/$name.wav"
  else
    # The game cuts the silence of the MP3 off itself, so ffmpeg must leave it.
    ffmpeg -v error -y -flags2 +skip_manual -i "public/audio/$name.mp3" -c:a pcm_s16le "native/baked/sound/$name.wav"
  fi
done
ls -l native/baked/sound
