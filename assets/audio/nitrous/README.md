# `assets/audio/nitrous/` — track deck source audio

Ogg Vorbis instrumental beds for the in-garage Track Deck. These are original
recordings generated for this site — **no third-party audio is hosted here**,
and nothing is streamed from YouTube.

Replacing them is a one-line edit: point `TRACK_SOURCES` in
[`js/nitrous/p01.js`](../../../js/nitrous/p01.js) at your own files.

| File | Used by | Length | Size |
|------|---------|--------|------|
| `centerstage.ogg` | track `centerstage` | 26.0s | 84 KB |
| `party.ogg` | track `party` | 27.7s | 85 KB |
| `vis1.ogg` | track `vis1` | 27.7s | 85 KB |
| `vis2.ogg` | track `vis2` | 27.7s | 85 KB |

Vorbis in an Ogg container is supported by every current browser and streams
before the whole file arrives, which is why the deck can switch tracks with no
gap. If you swap in AAC/MP3, keep them short and mono below ~100 KB so the
mobile path stays fast.
