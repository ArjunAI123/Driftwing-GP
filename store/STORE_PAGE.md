# Driftwing GP: store page

Copy for the jam listing. Paste each section into the matching field. The screenshots and trailer live next to this file once they're made.

## Title

Driftwing GP

## Tagline

Chase the sun. Drift to charge your wing. Glide the shortcut.

## Short description (one line)

A 3D world-tour racer for the browser where every race sweeps through the time of day, and drifting charges a fold-out wing that glides you across the shortcuts.

## Description

**Click Drive and you're racing.** No install, no account, no loading screens between restarts.

Driftwing GP is an arcade racing game on a world tour of cinematic roads. It starts at Lake Kagami in Japan: a tunnel of a thousand vermilion shrine gates on a cedar hill, a koi garden, a lantern-lit lake town and a snow-capped volcano over all of it. Two things make it different:

- **Every race chases the sun.** The light, sky and weather move while you drive. Start a sprint at golden hour and finish it at dusk with the headlights on; race through rain on the shrine hill that clears to show the mountain at the lake; race the sunset as it drops straight into the volcano's crater.
- **The Driftwing.** Hold a drift and your wing meter fills. Arrive at a wing gate with a full wing and enough speed, and the car launches, unfolds its wing and glides straight over the koi pond and its red bridge while the road winds the long way round.

### What's in it

- **The Kagami Cup, 5 events over one long day:** sprints and circuit races against five rivals from golden hour to a misty dawn, a rain-soaked noon and a lantern-lit night, and a race against the sunset. Points go 25-18-15-12-10-8-6-4-2-1, and medals run from Bronze to **Zenith**.
- **2 routes at Lake Kagami:** Thousand Gates, a sprint through the Bamboo Esses drift zone (every slide counts double), up a tunnel of torii gates that opens onto the volcano and over the Koi Garden; and Mirror Lake, a circuit round the still water under the mountain. More cities follow.
- **8 cars in 4 classes**, all original designs named after seabirds: a rally hatch, a roadster, a grand tourer, a muscle coupe, two mid-engine sports cars and two hypercars, one of them electric. Buy them, upgrade the engine, tyres, suspension and weight, tune pressures, brake balance and the differential, and paint your own livery.
- **Six rivals with their own driving styles,** and a crew chief on the radio. Some brake late, some drift everything, and on Normal or Hard they use the wing gates too.
- **Rewind, instant restart and respawn.** Hold Q to rewind a mistake, press Enter to restart in under half a second, or R to respawn.
- **Photo mode** with depth of field, filters and frames, saving at 1920 px or more.
- **Full replays** with a TV director that cuts between trackside cameras, helicopter shots and onboards, and never misses a glide.
- Keyboard, mouse or a controller, in the race and in every menu. Every key can be remapped.

### Controls

| | Keyboard | Controller |
|---|---|---|
| Drive | W A S D or arrows | triggers and left stick |
| Drift | Space | A |
| Driftwing (boost, or glide at a gate) | Left Shift or E | B or RB |
| Rewind (hold) | Q | X |
| Respawn / restart | R / Enter | d-pad up / Back |
| Camera / pause / photo | C / Esc / F | Y / Start / d-pad down |

### Made for the jam

Driftwing GP was made from scratch during OpenGame Game Jam #1, from 3 December 2026. The commit history on GitHub shows the whole build. The cars, the world, the sky and the engine sounds are all made in code. Everything is in the download: the game runs with the internet off, sends nothing anywhere, and has no ads, payments or tracking.

### AI tools

AI tools made some of the files that ship in the game, ahead of time. Nothing calls an AI service while you play, and no key is in the build.

- **ElevenLabs:** the crew chief's and rivals' radio voices, the ambient sound beds and the music.
- **fal.ai:** the illustrations: the key art, the event cards and the portraits.
- **Meshy:** the winner's trophy.

`SPONSOR_USAGE.md` in the repository lists every file each tool made and where the game uses it.

## Genre and tracks

- **Primary genre:** Racing & sports
- **Sponsor tracks:** ElevenLabs, fal and Meshy AI, but only for the tools whose files are actually in the uploaded build (run the `gen:*` scripts first, see SPONSOR_USAGE.md).

## Tags

Racing, Driving, Arcade, 3D, Singleplayer, Time of day, Drifting, Browser

## Technical notes for judges

- Static build: open `index.html` from any web server. About 1.4 MB before the sponsor files (well under the 40 MB first-frame budget).
- Quality presets (Low to Ultra) are picked by a short benchmark on first launch; dynamic resolution holds the frame rate. Settings → Graphics changes them.
- Sound starts on the first click and can be turned down in Settings → Audio.
- Progress saves in the browser only.
