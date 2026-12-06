# `assets/audio/` — Real Cast Voice Drop-In Slots (`#asta`)

Zero AI-generated or TTS voices are used on this site. All filenames below are automatically probed (`HEAD`) and played directly by the `#asta` page when committed to this repository (or loaded offline in your browser via **LOAD .MP3** inside `#bc-voice`, saved locally in `IndexedDB: loxdpsy_bc_audio_v1`).

| Filename | Slot | Triggered On |
| :--- | :--- | :--- |
| `asta-unite.mp3` | Devil Union (`unite`) | Devil Union (4-Horn) stage, Unite button, `#asta` loader VO |
| `asta-true-union.mp3` | True Devil Union (`true-union`) | 5-Horned True Union (Ch. 327) stage & voice button |
| `asta-equinox.mp3` | Infinite Slash: Equinox (`equinox`) | Complete Fusion / Demon-Slasher Equinox slash |
| `asta-zetten.mp3` | Zetten (`zetten`) | Partial + Zetten iaido slash |
| `asta-wizard-king.mp3` | 29th Wizard King (`wizard-king`) | Final Ch. 392 Wizard King stage |
| `liebe-voice.mp3` | Liebe (`liebe`) | Liebe voice button (JP: Nobuhiko Okamoto / EN: Bryce Papenbrook) |
| `nitrous-tag.mp3` | Don Toliver *NITROUS* tag (`#dontoliver`) | Fires on Phase 2 of the `#dontoliver` *NITROUS* loading screen when **`N I T R O U S`** slams in (also loadable offline via `MENU → Load "NITROUS" Tag .mp3`) |

> **1-Click GitHub Actions Auto-Fetch (`.github/workflows/fetch-audio.yml`):**
> Open [**Actions → Fetch Audio Clips (`assets/audio`) → Run workflow**](https://github.com/loxdpsy/loxdpsy/actions/workflows/fetch-audio.yml), pick any slot above (e.g. `asta-unite`), paste a direct `.mp3`/`.wav`/`.ogg` URL **or** a YouTube / Shorts clip URL, optionally set `start_time` (e.g. `0:04.2`) and `duration` (seconds, max `30`), and click **Run workflow**. GitHub Actions downloads, trims, normalizes (`-14 LUFS`, `192k` MP3 via `ffmpeg` + `yt-dlp`), and commits the clip straight to `assets/audio/<slot>.mp3`. Choose `fetch-official-defaults` (no URL needed) to mirror the official `dontoliver.com` *NITROUS* voice MP3 (`nitrous-tag.mp3`) and raw JP Asta cuts from `animeclipsraw.fr`.
>
> **Note:** External soundboards such as `101soundboards.com` gate audio files behind Cloudflare and expiring `?md5=&expires=` signed tokens and cannot be hotlinked or fetched automatically from automated build sandboxes. Commit only short, real human cast clips you have downloaded directly, or load them locally in your browser without committing copyrighted audio to Git.
