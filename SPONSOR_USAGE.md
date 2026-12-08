# Sponsor tools: what they make and where it goes

Driftwing GP uses three sponsor tools: **ElevenLabs**, **fal.ai** and **Meshy**. All three are used **ahead of time only**. A script on the developer's computer asks the tool for a file, and that file ships with the game.

- Nothing in the game calls an AI service while you play. The build makes no requests to any other website: the offline playtest blocks every other address and fails if the game tries one.
- API keys are read from environment variables on the developer's computer, only while a script runs. They are never written to a file in the repository or the build.
- `npm run build` scans the build for anything that looks like a key (`sk_`, `Bearer`, `FAL_KEY`, `ELEVEN`, `MESHY` and similar) and fails if it finds one.
- Every file a script makes is logged in `sponsor-log/<tool>.json`: its prompt, model, seed or task id, size and date. That way each file can be traced, and made again the same way.
- Until a tool's files exist, the game uses fallbacks made in code: synthesised sounds, drawn postcards, a built trophy and subtitles without voices. Each file replaces its fallback as soon as it is in `public/`.

## Status (7 December 2026)

The five scripts are written and tested with `--dry-run`, which shows what each would make and its rough cost without sending anything. **No files have been generated yet**: the keys haven't been supplied. This file will list the real results once they are.

| Tool | Script | Files | Rough size of the job |
|---|---|---|---|
| ElevenLabs | `gen:voice` | 51 voice lines | about 2,540 characters of speech |
| ElevenLabs | `gen:sfx` | 6 ambience loops, 5 one-shot effects | about 170 s of sound |
| ElevenLabs | `gen:music` | 5 instrumental tracks | about 9 minutes of music |
| fal.ai | `gen:images` | 10 illustrations | about 7 megapixels |
| Meshy | `gen:models` | 1 textured 3D model (the trophy) | about 30 credits |

The game began as a tour of one invented coast, the Solmara Coast; its routes were retired on 7 December 2026 for the world tour, and the scripts now make Lake Kagami's files instead. None of the coast's files had been made.

## ElevenLabs

### Voices (`npm run gen:voice`, files in `public/voice/`)

The team radio: **Tess Marlow**, your crew chief, has 39 lines (the start, gates, glides, laps, the finish and more), 18 of them for Lake Kagami's events and routes. Each of the four rivals has 3 lines, 1 of them for Lake Kagami: **Mags Ferro**, **Nyx Calder**, **Dario Venn** and **Celeste Arden**. Every city adds its own lines (`src/cities/<city>/radio.ts`), and the script reads them all.

- The lines themselves live in `src/game/radio.ts`. The game shows them as subtitles whether or not the voice files exist.
- Model: `eleven_v4`, falling back to `eleven_multilingual_v2`. Voices are cast from `scripts/sponsor/voices.json`, from a voice in the account named after the character, or (with `--design`) designed from each character's brief with `eleven_ttv_v3`.
- Audio tags such as `[calm]` or `[sighs]` set the delivery. Lake Kagami's lines have none yet.

### Sound effects and ambience (`npm run gen:sfx`, files in `public/audio/`)

Model: `eleven_text_to_sound_v3`, falling back to v2.

| File | Plays |
|---|---|
| `amb_cedar` | Lake Kagami's shrine hill: cedars in the wind and a temple bell far off (loop) |
| `amb_lake` | Lake Kagami's shore: water lapping, reeds and a village across the lake (loop) |
| `amb_night` | every route after sunset (loop) |
| `amb_rain` | rain showers (loop) |
| `amb_crowd` | the start and finish area (loop) |
| `amb_glide` | while the Driftwing glides (loop) |
| `sfx_wing_deploy` | the wing unfolding at a gate |
| `sfx_glide_land` | touching down after a glide |
| `sfx_gate_ready` | a wing gate opening for you |
| `sfx_crowd_win` | winning a race |
| `sfx_shutter` | taking a photo in photo mode |

Each city names its places, and each place has a bed, `amb_<place>`. Engines, tyres, wind, impacts and the interface are synthesised live in code (`src/audio/audio.ts`). Generated clips can't follow an engine's revs.

### Music (`npm run gen:music`, files in `public/audio/`)

Model: `music_v2_5`, instrumental only.

| File | Plays |
|---|---|
| `music_title` | the title screen and menus |
| `music_race_day` | racing in daylight and golden hour |
| `music_race_dusk` | racing at sunset |
| `music_race_night` | racing after dark |
| `music_results` | the results screen |

The race music crossfades between day, dusk and night as the sun moves during a race ("Chasing the Sun"). It plays in every city, so its prompts name no place and no artist.

## fal.ai (`npm run gen:images`, files in `public/art/`)

Model: `fal-ai/flux/dev`. Every prompt ends with "no text, no letters, no logos", so no fake brands or garbled words appear.

| File | Used for |
|---|---|
| `boot` | the key art: the Credits page and the jam's cover image |
| `postcard_japan-gates`, `postcard_japan-lake` | the event cards in Career, one per route (`postcard_<route id>`) |
| `portrait_tess`, `_mags`, `_nyx`, `_dario`, `_celeste`, `_rook`, `_pia` | radio subtitles and the standings |

Without these files, the postcards are drawn in code: the sky and weather in `src/ui/postcard.ts`, and the land by each city's art module (Lake Kagami's in `src/cities/japan/postcard.ts`).

## Meshy (`npm run gen:models`, files in `public/models/`)

Text to 3D on Meshy's latest model, textured with PBR materials and remeshed to a triangle budget.

| File | Triangles | Where |
|---|---|---|
| `trophy` | 12,000 | the winner's trophy on the results screen (shown for a gold medal or better) |

The model is checked as it arrives (it must really be a GLB file), then listed in `public/models/index.json`. The trophy is drawn once into a picture by a small renderer of its own; without the file, a cup built in code stands in. Every city's trackside props (Lake Kagami's shrine, gates, lanterns, pagoda and town) are built in code; a model joins the list only once a city's art swaps it in for one of its own.

The cars are not made with Meshy. They're built in code, so liveries, upgrades and the Driftwing can change them.

## Making the files

```bash
npm run gen:voice -- --dry-run     # see what would be made; no key needed
ELEVENLABS_API_KEY=… npm run gen:voice
ELEVENLABS_API_KEY=… npm run gen:sfx
ELEVENLABS_API_KEY=… npm run gen:music
FAL_KEY=… npm run gen:images
MESHY_API_KEY=… npm run gen:models
npm run build                      # also scans the build for keys
```

Each script only makes the files that are missing or whose prompt changed. `--force` remakes them, and `--only <ids>` limits a run to some files.
