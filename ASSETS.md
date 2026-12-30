# Artwork, audio and third-party notices

[English overview](README.md) · [راهنمای فارسی](README.fa.md)

**Jacket or Run — فرار از پزشکیان** is a fictional satire by Amirhossein Avizheh — AiVizheh. The [MIT License](LICENSE) covers the original source code, including tests, authoring scripts, asset generators and audio synthesis code.

**Original artwork © 2026 Amirhossein Avizheh — AiVizheh. All rights reserved.** The models, textures, screenshots and other original artwork are excluded from the code license. Contact the author for permission to reuse or redistribute them.

Third-party notices follow. Each third-party component below retains its own license.

## Project artwork

| Shipped material | Source and attribution |
| --- | --- |
| [Inspector](public/inspector.glb) | Original Blender caricature of Masoud Pezeshkian for the fictional inspector role. [Geometry](tools/inspector.py), [face](tools/portrait.py), [body](tools/winter_body.py), [materials and rig](tools/atelier.py) and [runtime animation](src/inspector.ts). The three private photographs guided the sculpt. They are excluded from the repository and the model materials. |
| [Kitchen objects](public/metalwork.glb) | [Blender metalwork script](tools/metalwork.py) for the tea service, samovar, stove fittings, dishes and pans. |
| [Alley figures](public/vigil.glb) | Original stationary sculpture of a mother and child, authored with the [vigil script](tools/vigil.py). |
| [Surface maps](public/surfaces) | Project-generated WebP wood, carpet, cloth, stone, frost and winter sky textures. [Textiles](tools/textiles.py), [loom](tools/loom.py), [winter maps](tools/snow_maps.py). |
| House and alley | Three.js geometry and procedural material details created for this project. [Interior](src/house.ts), [alley](src/alley.ts), [flag and wall writing](src/testimony.ts), [props](src/remnants.ts). |
| Music, cues and dialogue | Original browser synthesis in [synth.ts](src/synth.ts), [score.ts](src/score.ts) and [audio.ts](src/audio.ts). All dialogue is fictional and appears in Persian subtitles. There are no recorded or imitated voices. |
| [README screenshots](docs/screenshots) | Frames captured from the deployed browser game with Playwright. |
| [Page artwork](docs/page) | Clips captured from the game, and tiles and cards drawn in code for this repository. |

## Story mode additions

The story mode is an unofficial extension of the game above. It reuses the original inspector, coat, textures and house, and adds the material below. Every named politician is a fictional caricature in a satire. None of the lines are real quotations.

| Shipped material | Source |
| --- | --- |
| [Neighbours](public/neighbours.glb) and [statesmen](public/statesmen.glb) | Blender caricatures sculpted from the original inspector's head. [Likenesses, beards, headwear and robes](tools/neighbours.py), [packer](tools/pack-neighbours.mjs), [runtime](src/story/people.ts). No photographs are included in the repository or the materials. |
| [House and street kit](public/houses.glb) | [Blender script](tools/houses.py) for window surrounds, shutters, balconies, doors, coolers, lamps, chandeliers and the three parked cars. [Packer](tools/pack-houses.mjs), [placement](src/story/homes.ts), [instancing](src/story/hung.ts). |
| [Far neighbourhood](public/skyline.glb) | [Blender script](tools/skyline.py) for six buildings and two lived-in roofs, each in up to three steps of detail. [Packer](tools/pack-skyline.mjs), [placement and culling](src/story/skyline.ts). |
| [Doors](public/doors.glb), [wall and room detail](public/details.glb) and [rooms to find](public/hideouts.glb) | Blender scripts for the [doors](tools/doors.py), the [detail](tools/details.py) and the [laboratory, save rooms and mirrors](tools/hideouts.py). [Packer](tools/pack-kit.mjs), [lighter copies for old phones](tools/dim.mjs). |
| [Gate of the player's house](public/homegate.glb) | [Blender script](tools/homegate.py), [packer](tools/pack-kit.mjs), [runtime](src/story/homegate.ts). |
| [Two chemists](public/chemists.glb) | Blender caricatures made with the neighbours' script, a nod to a television series. Their lines are invented. |
| Town surfaces, room paintings and curtains | [Town](tools/town_surfaces.py), [rooms](tools/rooms.py) and [curtains](tools/curtains.py), generated for this project. |
| Number plates | [Drawn in code](src/story/plates.ts) after the layout of Iranian plates, with invented numbers. |
| Gramophone music | The save rooms and the laboratory ask SoundCloud's own player for two tracks when the browser is online. Where it is blocked, the save rooms use Aparat's. They are not part of this repository. Offline, a tune [synthesised in the browser](src/story/turntable.ts) plays. |
| Town, rooms and furniture | Three.js geometry with baked lamp light. [Town](src/story/city.ts), [furniture](src/story/furniture.ts). |
| Cloth, wood, brick, snow and metal relief | [Shader and maps](src/story/relief.ts), made in the browser from the original surface maps and procedural noise. |
| [Closing song](public/afterglow.mp3) | Synthesised by [song.mjs](tools/song.mjs). There are no recorded or imitated voices. |
| [Voices](public/voice) | Every sentence is synthetic speech made with Google's Gemini text-to-speech and its stock voices, then [listed](tools/voice-lines.mjs) and [packed](tools/voices.py). The voices are invented for the cartoon characters. None is a recording or an imitation of a real person. |

## Components shipped in the browser

| Component | Credit and license |
| --- | --- |
| [Three.js](https://github.com/mrdoob/three.js) and its addons | Three.js authors · [MIT](public/licenses/three.txt) |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) decoder | Arseny Kapoulkine · [MIT](public/licenses/meshoptimizer.txt) |
| [Vazirmatn](https://github.com/rastikerdar/vazirmatn) variable font via Fontsource | The Vazirmatn Project Authors · [SIL Open Font License 1.1](public/licenses/vazirmatn.txt) |

The Windows app also carries [Electron](https://github.com/electron/electron) (MIT) with the notices of Chromium beside the program.

The PlayStation 4 package carries changed programs of [OrbisWeb](https://github.com/iHaiDeeZ/OrbisWeb) 1.10 by iHaiDeeZ ([GPL-2.0-or-later](apps/ps4/GPL-2.0.txt)). [The notice](apps/ps4/NOTICE.txt) names the changes and where the source is.

Vite copies [the notices](public/licenses) into the published site. Keep these files with distributions. The root [lockfile](package-lock.json) and [tool lockfile](tools/package-lock.json) record dependency versions. Build and test dependencies are installed from npm.

## Optional asset authoring

The game uses the included GLBs and WebP files directly. Asset authors can work in a separate checkout using Blender 5.3 and the Python scripts under `tools/`. The texture scripts use Pillow, NumPy and OpenCV. Install the optional glTF tools with `npm ci --prefix tools`. The packers use glTF Transform, meshoptimizer and the Khronos glTF validator. Run them from the repository root after exporting the corresponding raw model. For example, to regenerate the kitchen objects:

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/metalwork.py
node tools/pack-metalwork.mjs
```

Authoring may replace runtime files. Compare the result in the game and check its license, appearance and size before including it in a pull request.
