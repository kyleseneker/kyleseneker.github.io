# Room radio masters

The site uses the finished MP3s in `public/radio/`. The Astro build and browser need no music production tools. This folder is for editing the music.

`songs.py` holds the scores. Each line uses MIDI pitches, with a dot for a rest, a dash to extend a note, and a slash for an upward bend from below. A space separates steps and a vertical bar separates measures. For example, `69/2 - 67 .` bends up a whole step into A, sustains it, plays G and rests. The default step is an eighth note.

`mix.py` plays the parts with custom oscillators and instruments sampled from S. Christian Collins’ [GeneralUser GS 2.0.3](https://www.schristiancollins.com/generaluser). The [license](https://github.com/mrbumpy409/GeneralUser-GS/blob/main/documentation/LICENSE.txt) permits use in music production. The bank stays outside the website. Its SHA-256 is pinned in the mixer because changing the sample order would change the instrumentation.

## Render a new mix

Use a working directory outside the checkout with `GeneralUser-GS.sf2` in it. The following commands assume you start in the repository root and have set `MUSIC_DIR` to that directory. The original render used Python 3.9.

```sh
repo="$PWD"
cd "$MUSIC_DIR"
python3 -m venv env
env/bin/python -m pip install numpy==2.0.2 scipy==1.13.1 pyloudnorm==0.2.0 imageio-ffmpeg==0.6.0
env/bin/python -B "$repo/scripts/music/songs.py" vine westport
```

Pass function names to replace selected tracks, or omit the names to render all eight. The mixer prints the duration and integrated loudness of each track. It exports stereo 32 kHz MP3s at 128 kbps with a target of −21 LUFS. If a duration changes, update the rounded seconds in `src/data/stations.ts` so the seek bar works before playback. Run `npm test` in the repository to verify the audio files and window links.
